export function getRegionFilterLabel(provinceName?: string, regencyName?: string) {
  if (regencyName) return `Wilayah: ${regencyName}`;
  if (provinceName) return `Provinsi: ${provinceName}`;
  return "Wilayah: seluruh lokasi";
}
