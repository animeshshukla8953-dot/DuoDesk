@echo off
setlocal
cd /d "%~dp0"
set WRANGLER_HIDE_BANNER=true
echo DuoDesk 1.1 - Cloudflare campus beta
echo Launches the public app duodesk-study-beta on your Cloudflare account.
echo Uses D1 duodesk-study-db. No old database or login keys are uploaded.
echo Read README.md first. Use your own Worker and D1 binding for upgrades.
echo Stop if an unrelated project uses these names.
where node >nul 2>&1
if errorlevel 1 goto nodeerror
where npm.cmd >nul 2>&1
if errorlevel 1 goto nodeerror
node -e "process.exit(['24','26'].includes(process.versions.node.split('.')[0]) ? 0 : 1)"
if errorlevel 1 goto nodeerror
if not exist wrangler.jsonc copy /-Y wrangler.example.jsonc wrangler.jsonc >nul
if not exist wrangler.jsonc goto failed
if not exist package-lock.json goto failed
choice /C YN /N /M "Install packages and run local checks? [Y/N] "
if errorlevel 2 goto done
call npm.cmd ci --include=dev --no-fund
if errorlevel 1 goto failed
call npm.cmd run check
if errorlevel 1 goto failed
call npm.cmd test
if errorlevel 1 goto failed
call npm.cmd run preview:build
if errorlevel 1 goto failed
echo The next step opens Cloudflare sign-in, prepares D1 and publishes a public link.
choice /C YN /N /M "Continue with Cloudflare deployment? [Y/N] "
if errorlevel 2 goto done
call npm.cmd run cloud:login
if errorlevel 1 goto failed
findstr /c:"database_id" wrangler.jsonc >nul
if not errorlevel 1 goto setup
call npm.cmd run cloud:create
if errorlevel 1 goto failed
:setup
findstr /c:"database_id" wrangler.jsonc >nul
if errorlevel 1 goto missing
call npm.cmd run cloud:setup
if errorlevel 1 goto failed
call npm.cmd run cloud:deploy
if errorlevel 1 goto failed
echo Deployment finished. Copy the workers.dev URL above. Test both pairs before sharing it.
goto done
:missing
echo The D1 ID is missing. See the recovery section in docs\DEPLOY.md.
goto done
:nodeerror
echo Install Node.js 24 or 26 with npm and reopen this folder.
goto done
:failed
echo The command above failed. Check docs\DEPLOY.md before retrying.
:done
pause
