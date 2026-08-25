async function fileExists(dirHandle, name) {
  try {
    await dirHandle.getFileHandle(name);
    return true;
  } catch {
    return false;
  }
}

async function resolveUniqueName(dirHandle, baseName, ext, currentName) {
  let candidate = `${baseName}.${ext}`;
  let suffix = 2;

  while (candidate !== currentName && (await fileExists(dirHandle, candidate))) {
    candidate = `${baseName}_${suffix}.${ext}`;
    suffix++;
  }

  return candidate;
}

export async function renameFileInPlace(dirHandle, sourceFile, baseName) {
  const ext = sourceFile.name.split('.').pop().toLowerCase();
  const finalName = await resolveUniqueName(dirHandle, baseName, ext, sourceFile.name);

  if (finalName === sourceFile.name) return finalName;

  const newHandle = await dirHandle.getFileHandle(finalName, { create: true });
  const writable = await newHandle.createWritable();
  await writable.write(sourceFile);
  await writable.close();

  await dirHandle.removeEntry(sourceFile.name);

  return finalName;
}
