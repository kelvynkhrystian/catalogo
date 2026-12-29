import {defineConfig} from '@playwright/test'
import 'dotenv/config'
export default defineConfig({testDir:'./tests',testMatch:'**/*.spec.ts',workers:1,timeout:60000,expect:{timeout:15000},use:{baseURL:'http://127.0.0.1:3002',channel:'chrome',reducedMotion:'reduce'},webServer:{command:'npm run dev -- -H 127.0.0.1',url:'http://127.0.0.1:3002',reuseExistingServer:true,timeout:120000}})