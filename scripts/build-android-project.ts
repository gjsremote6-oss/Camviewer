import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

const root = process.cwd();
const sourceDir = path.join(root, 'android');
const projectDir = path.join(root, 'android-project');
const files: string[] = [];

function copyProject(source: string, destination: string): void {
  for (const entry of fs.readdirSync(source, {withFileTypes: true})) {
    if (entry.name === 'build' || entry.name === '.gradle') continue;
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(destinationPath, {recursive: true});
      copyProject(sourcePath, destinationPath);
    } else {
      fs.mkdirSync(path.dirname(destinationPath), {recursive: true});
      fs.copyFileSync(sourcePath, destinationPath);
      files.push(path.relative(projectDir, destinationPath));
    }
  }
}

if (!fs.existsSync(sourceDir)) {
  throw new Error(`Android project not found: ${sourceDir}`);
}

fs.mkdirSync(projectDir, {recursive: true});
copyProject(sourceDir, projectDir);

const readme = `# LensaCam Android

Open this folder in Android Studio, or build a debug APK with Gradle:

\`\`\`sh
gradle assembleDebug
\`\`\`

The APK is written to \`app/build/outputs/apk/debug/app-debug.apk\`.

Camera discovery supports ONVIF WS-Discovery and common RTSP ports and paths.
Use a full RTSP/HTTP/HLS URL for devices requiring a vendor-specific stream
path. Cameras restricted to proprietary cloud protocols need their vendor app.
`;
fs.writeFileSync(path.join(projectDir, 'README.md'), readme);
files.push('README.md');

if (process.argv.includes('--zip')) {
  const zip = new JSZip();
  for (const relativePath of files) {
    zip.file(relativePath, fs.readFileSync(path.join(projectDir, relativePath)));
  }
  fs.writeFileSync(
    path.join(root, 'LensaCam-Android-APK-Project.zip'),
    await zip.generateAsync({type: 'nodebuffer'}),
  );
  console.log('Created LensaCam-Android-APK-Project.zip');
} else {
  console.log(`Created Android project at ${projectDir}`);
}
