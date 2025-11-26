/**
 * Shai Hulud 2.0 Vulnerability Scanner
 * Main entry point for programmatic usage
 */

export {
  scanForVulnerabilities,
  scanForVulnerabilities as default
} from './lib/scanner.js'

// Default export for CommonJS compatibility
