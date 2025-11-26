/**
 * Sha1 Hulud 2.0 Vulnerability Scanner Core Library
 * Supports monorepos: Turborepo, Yarn workspaces, pnpm workspaces, Lerna, Rush, etc.
 */

import fs from 'node:fs'
import path from 'node:path'
import https from 'node:https'
import { glob } from 'glob'

const IOC_URL =
  'https://raw.githubusercontent.com/DataDog/indicators-of-compromise/main/shai-hulud-2.0/consolidated_iocs.csv'

const fetchIOCs = () =>
  new Promise((resolve, reject) => {
    https
      .get(IOC_URL, response => {
        let data = ''
        response.on('data', chunk => {
          data += chunk
        })
        response.on('end', () => resolve(data))
      })
      .on('error', reject)
  })

const parseCSV = csvData => {
  const lines = csvData.split('\n')
  const packages = new Map()

  for (let index = 1; index < lines.length; index++) {
    const line = lines[index].trim()
    if (!line) continue

    const parts = line.split(',')
    if (parts.length >= 2) {
      const packageName = parts[0].trim()
      let versions = parts[1].trim()

      if (versions.startsWith('"') && versions.endsWith('"')) {
        versions = versions.slice(1, -1)
      }

      packages.set(
        packageName,
        versions.split(',').map(v => v.trim())
      )
    }
  }

  return packages
}

const detectWorkspaceType = (rootPackageJson, projectRoot) => {
  if (rootPackageJson.workspaces) {
    if (Array.isArray(rootPackageJson.workspaces)) {
      return { type: 'yarn/pnpm', patterns: rootPackageJson.workspaces }
    }
    if (rootPackageJson.workspaces.packages) {
      return {
        type: 'yarn/pnpm',
        patterns: rootPackageJson.workspaces.packages
      }
    }
  }

  if (rootPackageJson.pnpm?.workspaces) {
    return { type: 'pnpm', patterns: rootPackageJson.pnpm.workspaces }
  }

  if (fs.existsSync(path.join(projectRoot, 'turbo.json'))) {
    const turboConfig = JSON.parse(
      fs.readFileSync(path.join(projectRoot, 'turbo.json'), 'utf8')
    )
    if (turboConfig.pipeline) {
      return { type: 'turborepo', patterns: ['apps/*', 'packages/*'] }
    }
  }

  if (fs.existsSync(path.join(projectRoot, 'lerna.json'))) {
    const lernaConfig = JSON.parse(
      fs.readFileSync(path.join(projectRoot, 'lerna.json'), 'utf8')
    )
    return { type: 'lerna', patterns: lernaConfig.packages || ['packages/*'] }
  }

  if (fs.existsSync(path.join(projectRoot, 'rush.json'))) {
    const rushConfig = JSON.parse(
      fs.readFileSync(path.join(projectRoot, 'rush.json'), 'utf8')
    )
    const patterns = rushConfig.projects?.map(p => p.projectFolder) || []
    return { type: 'rush', patterns }
  }

  return { type: 'single', patterns: ['.'] }
}

const findWorkspacePackages = (workspaceConfig, projectRoot) => {
  const packages = []

  for (const pattern of workspaceConfig.patterns) {
    try {
      const packageJsonPattern = path.join(projectRoot, pattern, 'package.json')
      const matches = glob.sync(packageJsonPattern, {
        ignore: ['**/node_modules/**']
      })

      for (const match of matches) {
        const packageDirectory = path.dirname(match)
        const relativePath = path.relative(projectRoot, packageDirectory)

        try {
          const packageJson = JSON.parse(fs.readFileSync(match, 'utf8'))
          packages.push({
            name: packageJson.name || path.basename(packageDirectory),
            path: packageDirectory,
            relativePath: relativePath || '.',
            packageJson
          })
        } catch {
          // Skip invalid package.json files
        }
      }
    } catch {
      // Skip invalid patterns
    }
  }

  return packages
}

const readAllDependencies = projectRoot => {
  const rootPackageJsonPath = path.join(projectRoot, 'package.json')

  if (!fs.existsSync(rootPackageJsonPath)) {
    throw new Error('package.json not found in project root')
  }

  const rootPackageJson = JSON.parse(
    fs.readFileSync(rootPackageJsonPath, 'utf8')
  )
  const workspaceConfig = detectWorkspaceType(rootPackageJson, projectRoot)
  const packages = findWorkspacePackages(workspaceConfig, projectRoot)

  const allDependencies = new Map()
  const packageInfo = []

  for (const packageItem of packages) {
    const deps = {
      ...packageItem.packageJson.dependencies,
      ...packageItem.packageJson.devDependencies,
      ...packageItem.packageJson.peerDependencies,
      ...packageItem.packageJson.optionalDependencies
    }

    packageInfo.push({
      name: packageItem.name,
      path: packageItem.relativePath,
      dependencyCount: Object.keys(deps).length
    })

    for (const [depName, version] of Object.entries(deps)) {
      if (!allDependencies.has(depName)) {
        allDependencies.set(depName, [])
      }
      allDependencies.get(depName).push({
        version,
        package: packageItem.name,
        path: packageItem.relativePath
      })
    }
  }

  return {
    dependencies: allDependencies,
    packages: packageInfo,
    workspaceType: workspaceConfig.type
  }
}

const scanAllNodeModules = projectRoot => {
  const allPackages = new Map()
  const nodeModulesLocations = []

  const rootNodeModules = path.join(projectRoot, 'node_modules')
  if (fs.existsSync(rootNodeModules)) {
    nodeModulesLocations.push({ path: rootNodeModules, location: 'root' })
  }

  const workspaceNodeModules = glob.sync('**/node_modules', {
    cwd: projectRoot,
    ignore: ['node_modules/**', '**/node_modules/**/node_modules/**']
  })

  for (const nmPath of workspaceNodeModules) {
    const fullPath = path.join(projectRoot, nmPath)
    const location = path.dirname(nmPath)
    nodeModulesLocations.push({ path: fullPath, location })
  }

  const scanNodeModulesDirectory = (nodeModulesPath, location) => {
    const packages = new Set()

    const scan = (directory, prefix = '') => {
      try {
        const items = fs.readdirSync(directory)

        for (const item of items) {
          if (item.startsWith('.')) continue

          const itemPath = path.join(directory, item)
          if (fs.statSync(itemPath).isDirectory()) {
            if (item.startsWith('@')) {
              scan(itemPath, `${item}/`)
            } else {
              const packageName = prefix + item
              packages.add(packageName)

              const packageJsonPath = path.join(itemPath, 'package.json')
              if (fs.existsSync(packageJsonPath)) {
                try {
                  const packageJson = JSON.parse(
                    fs.readFileSync(packageJsonPath, 'utf8')
                  )
                  if (!allPackages.has(packageName)) {
                    allPackages.set(packageName, [])
                  }
                  allPackages.get(packageName).push({
                    version: packageJson.version,
                    location,
                    path: itemPath
                  })
                } catch {
                  // Skip invalid package.json
                }
              }
            }
          }
        }
      } catch {
        // Ignore errors
      }
    }

    scan(nodeModulesPath)
    return packages
  }

  let totalPackages = 0
  for (const { path: nmPath, location } of nodeModulesLocations) {
    const packages = scanNodeModulesDirectory(nmPath, location)
    totalPackages += packages.size
  }

  return {
    packages: allPackages,
    totalCount: totalPackages,
    locations: nodeModulesLocations.length
  }
}

export const scanForVulnerabilities = async (options = {}) => {
  const {
    directory = process.cwd(),
    outputFile = 'vulnerability-report.json',
    quiet = false,
    colors = true
  } = options

  const c = colors
    ? {
        red: '\u001B[31m',
        green: '\u001B[32m',
        yellow: '\u001B[33m',
        blue: '\u001B[34m',
        magenta: '\u001B[35m',
        cyan: '\u001B[36m',
        reset: '\u001B[0m',
        bold: '\u001B[1m'
      }
    : {
        red: '',
        green: '',
        yellow: '',
        blue: '',
        magenta: '',
        cyan: '',
        reset: '',
        bold: ''
      }

  const log = (...args) => {
    if (!quiet) console.log(...args)
  }

  try {
    log(
      `${c.bold}${c.cyan}🔍 Sha1 Hulud 2.0 Vulnerability Scanner (Monorepo Support)${c.reset}\n`
    )

    const csvData = await fetchIOCs()
    const vulnerablePackages = parseCSV(csvData)

    log(
      `${c.green}✅ Loaded ${vulnerablePackages.size} vulnerable packages from IOC list${c.reset}`
    )

    const {
      dependencies,
      packages: workspacePackages,
      workspaceType
    } = readAllDependencies(directory)
    const totalDeps = [...dependencies.keys()].length

    log(
      `${c.blue}📦 Detected ${workspaceType} workspace with ${workspacePackages.length} packages${c.reset}`
    )
    log(
      `${c.green}✅ Found ${totalDeps} unique dependencies across ${workspacePackages.length} packages${c.reset}`
    )

    if (workspacePackages.length > 1) {
      log(`${c.blue}📋 Workspace packages:${c.reset}`)
      for (const packageItem of workspacePackages) {
        log(
          `   ${c.cyan}${packageItem.name}${c.reset} (${packageItem.path}) - ${packageItem.dependencyCount} deps`
        )
      }
    }

    const {
      packages: installedPackages,
      totalCount,
      locations
    } = scanAllNodeModules(directory)
    log(
      `${c.green}✅ Found ${totalCount} packages across ${locations} node_modules locations${c.reset}\n`
    )

    const vulnerabilities = []

    for (const [packageName, usages] of dependencies) {
      if (vulnerablePackages.has(packageName)) {
        for (const usage of usages) {
          vulnerabilities.push({
            name: packageName,
            version: usage.version,
            location: `${usage.package} (${usage.path})`,
            vulnerableVersions: vulnerablePackages.get(packageName),
            type: 'declared',
            workspace: usage.package
          })
        }
      }
    }

    for (const [packageName, installations] of installedPackages) {
      if (
        vulnerablePackages.has(packageName) &&
        !dependencies.has(packageName)
      ) {
        for (const installation of installations) {
          vulnerabilities.push({
            name: packageName,
            version: installation.version || 'unknown',
            location: `node_modules (${installation.location})`,
            vulnerableVersions: vulnerablePackages.get(packageName),
            type: 'transitive',
            workspace: installation.location
          })
        }
      }
    }

    log(`${c.bold}${c.magenta}📊 SCAN RESULTS${c.reset}\n`)

    if (vulnerabilities.length === 0) {
      log(`${c.bold}${c.green}🎉 NO VULNERABLE PACKAGES FOUND!${c.reset}`)
      log(
        `${c.green}Your ${workspaceType} workspace appears to be clean from Sha1 Hulud 2.0 compromised packages.${c.reset}\n`
      )
    } else {
      log(
        `${c.bold}${c.red}⚠️  FOUND ${vulnerabilities.length} POTENTIALLY VULNERABLE PACKAGES:${c.reset}\n`
      )

      const groupedVulns = new Map()
      for (const vuln of vulnerabilities) {
        if (!groupedVulns.has(vuln.name)) {
          groupedVulns.set(vuln.name, [])
        }
        groupedVulns.get(vuln.name).push(vuln)
      }

      let index = 1
      for (const [packageName, vulns] of groupedVulns) {
        log(`${c.bold}${index}. ${packageName}${c.reset}`)
        log(
          `   Vulnerable Versions: ${c.red}${vulns[0].vulnerableVersions.join(', ')}${c.reset}`
        )
        log(`   Found in:`)

        for (const vuln of vulns) {
          const typeIcon = vuln.type === 'declared' ? '📦' : '🔗'
          log(
            `     ${typeIcon} ${c.cyan}${vuln.location}${c.reset} - v${c.blue}${vuln.version}${c.reset}`
          )
        }
        log('')
        index++
      }

      log(`${c.bold}${c.red}🔧 RECOMMENDED ACTIONS:${c.reset}`)
      log(
        `${c.yellow}1. Remove or replace vulnerable packages from affected workspaces${c.reset}`
      )
      log(`${c.yellow}2. Update to safe versions if available${c.reset}`)
      log(`${c.yellow}3. Run workspace-specific dependency audits${c.reset}`)
      log(
        `${c.yellow}4. Consider using lockfiles for consistent versions${c.reset}\n`
      )
    }

    const report = {
      timestamp: new Date().toISOString(),
      workspaceType,
      totalVulnerableInIOC: vulnerablePackages.size,
      totalWorkspacePackages: workspacePackages.length,
      totalUniqueDependencies: totalDeps,
      totalInstalledPackages: totalCount,
      nodeModulesLocations: locations,
      vulnerabilitiesFound: vulnerabilities.length,
      workspacePackages,
      vulnerabilities
    }

    const reportPath = path.join(directory, outputFile)
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2))
    log(`${c.blue}📄 Detailed report saved to: ${outputFile}${c.reset}`)

    return report
  } catch (error) {
    if (!quiet) {
      console.error(`${c.red}❌ Error: ${error.message}${c.reset}`)
    }
    throw error
  }
}
