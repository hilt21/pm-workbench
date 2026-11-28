export function downloadJson(value: unknown, filename: string, indent = 2) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, indent)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
