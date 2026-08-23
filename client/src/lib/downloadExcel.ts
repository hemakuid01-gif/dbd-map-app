export type ExcelCell = string | number | boolean | Date | null | undefined;

export type ExcelColumn = {
  header: string;
  width: number;
  numberFormat?: string;
};

export type FormattedWorkbookInput = {
  title: string;
  subtitle: string;
  sheetName: string;
  filename: string;
  columns: ExcelColumn[];
  rows: ExcelCell[][];
  note?: string;
};

function tableNameFrom(sheetName: string) {
  const normalized = sheetName.replace(/[^A-Za-z0-9]/g, "") || "Data";
  return `${normalized.slice(0, 80)}Table`;
}

export async function createFormattedWorkbook(input: FormattedWorkbookInput) {
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Sistem Surveilans DBD Jepara";
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet(input.sheetName.slice(0, 31), {
    views: [{ state: "frozen", ySplit: 4 }],
  });
  const lastColumnLetter = worksheet.getColumn(Math.max(1, input.columns.length)).letter;
  worksheet.mergeCells(`A1:${lastColumnLetter}1`);
  worksheet.getCell("A1").value = input.title;
  worksheet.getCell("A1").font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
  worksheet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
  worksheet.getCell("A1").alignment = { vertical: "middle" };
  worksheet.getRow(1).height = 28;

  worksheet.mergeCells(`A2:${lastColumnLetter}2`);
  worksheet.getCell("A2").value = input.subtitle;
  worksheet.getCell("A2").font = { italic: true, color: { argb: "FF475569" } };

  worksheet.mergeCells(`A3:${lastColumnLetter}3`);
  worksheet.getCell("A3").value = `Dibuat: ${new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}`;
  worksheet.getCell("A3").font = { size: 9, color: { argb: "FF64748B" } };

  worksheet.columns = input.columns.map((column) => ({ width: column.width }));
  worksheet.addTable({
    name: tableNameFrom(input.sheetName),
    ref: "A5",
    headerRow: true,
    totalsRow: false,
    style: { theme: "TableStyleMedium2", showRowStripes: true, showFirstColumn: false, showLastColumn: false },
    columns: input.columns.map((column) => ({ name: column.header, filterButton: true })),
    rows: input.rows.map((row) => row.map((value) => value ?? "")),
  });

  input.columns.forEach((column, index) => {
    if (column.numberFormat) worksheet.getColumn(index + 1).numFmt = column.numberFormat;
    worksheet.getColumn(index + 1).alignment = { vertical: "top", wrapText: true };
  });

  const lastDataRow = 5 + input.rows.length;
  worksheet.autoFilter = { from: "A5", to: `${lastColumnLetter}${Math.max(5, lastDataRow)}` };
  if (input.note) {
    const noteRow = lastDataRow + 3;
    worksheet.mergeCells(`A${noteRow}:${lastColumnLetter}${noteRow}`);
    worksheet.getCell(`A${noteRow}`).value = input.note;
    worksheet.getCell(`A${noteRow}`).font = { size: 9, italic: true, color: { argb: "FF64748B" } };
  }

  return workbook;
}

export async function downloadFormattedWorkbook(input: FormattedWorkbookInput) {
  const workbook = await createFormattedWorkbook(input);
  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = input.filename.endsWith(".xlsx") ? input.filename : `${input.filename}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}
