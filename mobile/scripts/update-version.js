#!/usr/bin/env node
/**
 * Zintli version management: app.json + android/app/build.gradle.
 * Ensures versionCode and iOS buildNumber increase for every store upload.
 */

const fs = require('fs');
const path = require('path');

const MOBILE_ROOT = path.join(__dirname, '..');
const APP_JSON = path.join(MOBILE_ROOT, 'app.json');
const BUILD_GRADLE = path.join(MOBILE_ROOT, 'android', 'app', 'build.gradle');

function readAppJson() {
  const raw = fs.readFileSync(APP_JSON, 'utf8');
  return JSON.parse(raw);
}

function getCurrent() {
  const appJson = readAppJson();
  const expo = appJson.expo || {};
  const android = expo.android || {};
  const ios = expo.ios || {};
  const version = expo.version || '1.0.0';
  const versionCode = typeof android.versionCode === 'number' ? android.versionCode : 1;
  const iosBuild = ios.buildNumber;
  const iosBuildNumber = typeof iosBuild === 'string' ? parseInt(iosBuild, 10) || 1 : (iosBuild || 1);
  return { version, versionCode, iosBuildNumber };
}

function writeAppJson(version, versionCode, iosBuildNumber) {
  const appJson = readAppJson();
  if (!appJson.expo) appJson.expo = {};
  if (!appJson.expo.android) appJson.expo.android = {};
  if (!appJson.expo.ios) appJson.expo.ios = {};
  appJson.expo.version = version;
  appJson.expo.android.versionCode = versionCode;
  appJson.expo.ios.buildNumber = String(iosBuildNumber);
  fs.writeFileSync(APP_JSON, JSON.stringify(appJson, null, 2) + '\n', 'utf8');
}

function updateBuildGradle(versionCode, versionName) {
  if (!fs.existsSync(BUILD_GRADLE)) return;
  let content = fs.readFileSync(BUILD_GRADLE, 'utf8');
  content = content.replace(/\bversionCode\s+\d+/, `versionCode ${versionCode}`);
  content = content.replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);
  fs.writeFileSync(BUILD_GRADLE, content, 'utf8');
}

function incrementBuild() {
  const current = getCurrent();
  const newVersionCode = current.versionCode + 1;
  const newIosBuild = current.iosBuildNumber + 1;
  writeAppJson(current.version, newVersionCode, newIosBuild);
  updateBuildGradle(newVersionCode, current.version);
  return {
    version: current.version,
    versionCode: newVersionCode,
    iosBuildNumber: newIosBuild
  };
}

function incrementVersion(type) {
  const current = getCurrent();
  const parts = current.version.split('.').map(Number);
  let [major = 1, minor = 0, patch = 0] = parts;
  switch (type) {
    case 'major': major++; minor = 0; patch = 0; break;
    case 'minor': minor++; patch = 0; break;
    case 'patch':
    default: patch++; break;
  }
  const newVersion = `${major}.${minor}.${patch}`;
  const newVersionCode = current.versionCode + 1;
  const newIosBuild = current.iosBuildNumber + 1;
  writeAppJson(newVersion, newVersionCode, newIosBuild);
  updateBuildGradle(newVersionCode, newVersion);
  return { version: newVersion, versionCode: newVersionCode, iosBuildNumber: newIosBuild };
}

function status() {
  const c = getCurrent();
  console.log('App version:      ', c.version);
  console.log('Android versionCode:', c.versionCode);
  console.log('iOS buildNumber:  ', c.iosBuildNumber);
}

function main() {
  const cmd = process.argv[2];
  const arg = process.argv[3];
  if (cmd === 'status' || cmd === 'current') {
    status();
    return;
  }
  if (cmd === 'increment-build' || cmd === 'inc-build') {
    const next = incrementBuild();
    console.log('Incremented build numbers:');
    console.log('  version:', next.version, '| versionCode:', next.versionCode, '| iOS build:', next.iosBuildNumber);
    return;
  }
  if (cmd === 'increment' || cmd === 'inc') {
    const type = (arg || 'patch').toLowerCase();
    if (!['major', 'minor', 'patch'].includes(type)) {
      console.error('Use: major | minor | patch');
      process.exit(1);
    }
    const next = incrementVersion(type);
    console.log('Incremented version:', type);
    console.log('  version:', next.version, '| versionCode:', next.versionCode, '| iOS build:', next.iosBuildNumber);
    return;
  }
  console.log('Usage: node scripts/update-version.js <command> [arg]');
  console.log('  status | current       - show current version and build numbers');
  console.log('  increment-build         - bump versionCode and iOS build number (keep version)');
  console.log('  increment [major|minor|patch] - bump version and build numbers');
  process.exit(1);
}

main();
