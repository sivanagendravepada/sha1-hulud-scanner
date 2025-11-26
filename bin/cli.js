#!/usr/bin/env node

/**
 * Sha1 Hulud 2.0 Vulnerability Scanner CLI
 * Scans JavaScript projects and monorepos for compromised packages
 */

import { scanForVulnerabilities } from '../lib/scanner.js'
import { parseArgs } from 'node:util'
import path from 'node:path'
import process from 'node:process'

const { values: options, positionals } = parseArgs({
  args: process.argv.slice(2),
  options: {
    help: { type: 'boolean', short: 'h' },
    version: { type: 'boolean', short: 'v' },
    output: { type: 'string', short: 'o' },
    quiet: { type: 'boolean', short: 'q' },
    'no-color': { type: 'boolean' },
    json: { type: 'boolean' }
  },
  allowPositionals: true
})

const colors = {
  red: '\u001B[31m',
  green: '\u001B[32m',
  yellow: '\u001B[33m',
  blue: '\u001B[34m',
  magenta: '\u001B[35m',
  cyan: '\u001B[36m',
  reset: '\u001B[0m',
  bold: '\u001B[1m'
}

// Disable colors if requested
if (options['no-color']) {
  for (const key of Object.keys(colors)) {
    colors[key] = ''
  }
}

const showHelp = () => {
  console.log(`
${colors.bold}${colors.cyan}Sha1 Hulud 2.0 Vulnerability Scanner${colors.reset}

${colors.bold}USAGE:${colors.reset}
  sha1-hulud-scan [options] [directory]

${colors.bold}OPTIONS:${colors.reset}
  -h, --help        Show this help message
  -v, --version     Show version number
  -o, --output      Output file for JSON report (default: vulnerability-report.json)
  -q, --quiet       Suppress console output (except errors)
  --json            Output results as JSON to stdout
  --no-color        Disable colored output

${colors.bold}EXAMPLES:${colors.reset}
  sha1-hulud-scan                    # Scan current directory
  sha1-hulud-scan /path/to/project   # Scan specific directory
  sha1-hulud-scan --quiet --json     # JSON output only
  sha1-hulud-scan -o security.json  # Custom report filename

${colors.bold}SUPPORTED PROJECTS:${colors.reset}
  • Single package projects
  • Turborepo monorepos
  • Yarn workspaces
  • pnpm workspaces
  • Lerna monorepos
  • Rush monorepos

${colors.bold}DATA SOURCE:${colors.reset}
  DataDog consolidated IOCs: https://github.com/DataDog/indicators-of-compromise
`)
}

const showVersion = () => {
  // Read version from package.json
  import('node:fs').then(fs => {
    import('node:url').then(url => {
      const __dirname = path.dirname(url.fileURLToPath(import.meta.url))
      const packagePath = path.join(__dirname, '..', 'package.json')
      const package_ = JSON.parse(fs.readFileSync(packagePath, 'utf8'))
      console.log(package_.version)
    })
  })
}

const main = async () => {
  if (options.help) {
    showHelp()
    return
  }

  if (options.version) {
    showVersion()
    return
  }

  const targetDirectory = positionals[0] || process.cwd()
  const outputFile = options.output || 'vulnerability-report.json'

  try {
    const result = await scanForVulnerabilities({
      directory: path.resolve(targetDirectory),
      outputFile,
      quiet: options.quiet,
      colors: !options['no-color']
    })

    if (options.json) {
      console.log(JSON.stringify(result, null, 2))
    }

    // Exit with appropriate code
    process.exit(result.vulnerabilitiesFound > 0 ? 1 : 0)
  } catch (error) {
    if (!options.quiet) {
      console.error(`${colors.red}❌ Error: ${error.message}${colors.reset}`)
    }
    process.exit(1)
  }
}

main()
