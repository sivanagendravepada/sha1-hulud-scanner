#!/usr/bin/env node

/**
 * Basic test suite for Sha1 Hulud Scanner
 */

import { scanForVulnerabilities } from '../index.js'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

console.log('🧪 Running Sha1 Hulud Scanner Tests\n')

// Test 1: Basic functionality
const testBasicScan = async () => {
  console.log('📋 Test 1: Basic scan functionality')

  try {
    const result = await scanForVulnerabilities({
      directory: path.resolve(__dirname, '..'),
      outputFile: 'test-report.json',
      quiet: true,
      colors: false
    })

    console.log('✅ Basic scan completed successfully')
    console.log(`   - Scanned ${result.totalUniqueDependencies} dependencies`)
    console.log(`   - Found ${result.vulnerabilitiesFound} vulnerabilities`)
    console.log(`   - Workspace type: ${result.workspaceType}`)

    // Clean up test report
    const reportPath = path.join(__dirname, '..', 'test-report.json')
    if (fs.existsSync(reportPath)) {
      fs.unlinkSync(reportPath)
    }

    return true
  } catch (error) {
    console.log(`❌ Basic scan failed: ${error.message}`)
    return false
  }
}

// Test 2: CLI availability
const testCLI = () => {
  console.log('\n📋 Test 2: CLI availability')

  try {
    const cliPath = path.join(__dirname, '..', 'bin', 'cli.js')
    if (fs.existsSync(cliPath)) {
      console.log('✅ CLI script exists')

      const stats = fs.statSync(cliPath)
      if (stats.mode & Number.parseInt('111', 8)) {
        console.log('✅ CLI script is executable')
      } else {
        console.log('⚠️  CLI script may not be executable')
      }

      return true
    } else {
      console.log('❌ CLI script not found')
      return false
    }
  } catch (error) {
    console.log(`❌ CLI test failed: ${error.message}`)
    return false
  }
}

// Test 3: Package structure
const testPackageStructure = () => {
  console.log('\n📋 Test 3: Package structure')

  const requiredFiles = [
    'package.json',
    'bin/cli.js',
    'lib/scanner.js',
    'index.js',
    'README.md'
  ]

  let allExist = true

  for (const file of requiredFiles) {
    const filePath = path.join(__dirname, '..', file)
    if (fs.existsSync(filePath)) {
      console.log(`✅ ${file} exists`)
    } else {
      console.log(`❌ ${file} missing`)
      allExist = false
    }
  }

  return allExist
}

// Test 4: Package.json validation
const testPackageJson = () => {
  console.log('\n📋 Test 4: Package.json validation')

  try {
    const packagePath = path.join(__dirname, '..', 'package.json')
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'))

    const requiredFields = ['name', 'version', 'main', 'bin', 'dependencies']
    let allValid = true

    for (const field of requiredFields) {
      if (packageJson[field]) {
        console.log(
          `✅ ${field}: ${typeof packageJson[field] === 'object' ? 'defined' : packageJson[field]}`
        )
      } else {
        console.log(`❌ ${field} missing`)
        allValid = false
      }
    }

    // Check bin entries
    if (packageJson.bin && packageJson.bin['sha1-hulud-scan']) {
      console.log('✅ CLI binary configured')
    } else {
      console.log('❌ CLI binary not configured')
      allValid = false
    }

    return allValid
  } catch (error) {
    console.log(`❌ Package.json test failed: ${error.message}`)
    return false
  }
}

// Run all tests
const runTests = async () => {
  const tests = [testPackageStructure, testPackageJson, testCLI, testBasicScan]

  let passed = 0
  let total = tests.length

  for (const test of tests) {
    const result = await test()
    if (result) passed++
  }

  console.log(`\n📊 Test Results: ${passed}/${total} tests passed`)

  if (passed === total) {
    console.log('🎉 All tests passed! Package is ready for distribution.')
    process.exit(0)
  } else {
    console.log('❌ Some tests failed. Please fix issues before publishing.')
    process.exit(1)
  }
}

runTests()
