require('dotenv').config({ quiet: true });

process.argv.splice(2, 0, 'codegen', '--test-id-attribute', 'data-test',
  process.env.BASE_URL || 'http://localhost:4200');
require('@playwright/test/cli');
