import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProjectDetail } from "@/lib/data/projects";
import { TASK_STATUS_LABELS } from "@/lib/constants/task-status";
import type { TaskStatus } from "@/lib/constants/task-status";
import { TASK_PRIORITY_LABELS } from "@/lib/constants/task-priority";
import type { TaskPriority } from "@/lib/constants/task-priority";
import ExcelJS from "exceljs";

/**
 * GET /api/projects/[projectId]/export
 * Xuất báo cáo tiến độ dự án dưới dạng file Excel (.xlsx).
 *
 * Styling: header đỏ Viettel, chữ trắng đậm; row header giai đoạn xanh đậm;
 * tất cả ô căn giữa ngang + dọc; viền mỏng toàn bảng.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const project = await getProjectDetail(supabase, projectId);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  // --- Build workbook ---
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "PMTask";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Tiến độ dự án");

  // Column definitions
  const columns = [
    { header: "STT", key: "stt", width: 8 },
    { header: "Công việc", key: "title", width: 45 },
    { header: "Đơn vị chủ trì", key: "department", width: 22 },
    { header: "Người phụ trách", key: "assignee", width: 22 },
    { header: "Bắt đầu dự kiến", key: "plannedStart", width: 18 },
    { header: "Hạn hoàn thành", key: "deadline", width: 18 },
    { header: "Ưu tiên", key: "priority", width: 14 },
    { header: "Trạng thái", key: "status", width: 18 },
    { header: "Ghi chú", key: "note", width: 30 },
  ];
  sheet.columns = columns;

  // ---------- Style constants ----------
  const VIETTEL_RED: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFEE0033" },
  };
  const PHASE_BLUE: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2B579A" },
  };
  const THIN_BORDER: Partial<ExcelJS.Borders> = {
    top: { style: "thin" },
    left: { style: "thin" },
    bottom: { style: "thin" },
    right: { style: "thin" },
  };
  const CENTER: Partial<ExcelJS.Alignment> = {
    horizontal: "center",
    vertical: "middle",
    wrapText: true,
  };
  const LEFT_CENTER: Partial<ExcelJS.Alignment> = {
    horizontal: "left",
    vertical: "middle",
    wrapText: true,
  };
  const WHITE_BOLD: Partial<ExcelJS.Font> = {
    bold: true,
    color: { argb: "FFFFFFFF" },
    size: 12,
  };

  // ---------- Title row (project name) ----------
  const titleRow = sheet.addRow([`Báo cáo tiến độ: ${project.name}`]);
  sheet.mergeCells(titleRow.number, 1, titleRow.number, columns.length);
  titleRow.height = 32;
  const titleCell = titleRow.getCell(1);
  titleCell.font = { bold: true, size: 16, color: { argb: "FFEE0033" } };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };

  // Subtitle row (partner + export date)
  const subtitleParts: string[] = [];
  if (project.partnerName) subtitleParts.push(`Đối tác: ${project.partnerName}`);
  subtitleParts.push(`Ngày xuất: ${new Date().toLocaleDateString("vi-VN")}`);
  const subtitleRow = sheet.addRow([subtitleParts.join("  |  ")]);
  sheet.mergeCells(subtitleRow.number, 1, subtitleRow.number, columns.length);
  subtitleRow.height = 24;
  const subtitleCell = subtitleRow.getCell(1);
  subtitleCell.font = { italic: true, size: 11, color: { argb: "FF4A4A4A" } };
  subtitleCell.alignment = { horizontal: "center", vertical: "middle" };

  // Summary row
  const allTasks = project.phases.flatMap((p) => p.tasks);
  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.status === "completed").length;
  const percent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
  const summaryRow = sheet.addRow([
    `Tổng tiến độ: ${completedTasks}/${totalTasks} task hoàn thành (${percent}%)`,
  ]);
  sheet.mergeCells(summaryRow.number, 1, summaryRow.number, columns.length);
  summaryRow.height = 24;
  const summaryCell = summaryRow.getCell(1);
  summaryCell.font = { bold: true, size: 11 };
  summaryCell.alignment = { horizontal: "center", vertical: "middle" };

  // Empty row
  sheet.addRow([]);

  // ---------- Table header ----------
  const headerRow = sheet.addRow(columns.map((c) => c.header));
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.fill = VIETTEL_RED;
    cell.font = WHITE_BOLD;
    cell.alignment = CENTER;
    cell.border = THIN_BORDER;
  });

  // ---------- Phase + task rows ----------
  let globalIndex = 0;

  for (const phase of project.phases) {
    const phaseCompleted = phase.tasks.filter((t) => t.status === "completed").length;
    const phaseTotal = phase.tasks.length;

    // Phase row header
    const phaseRow = sheet.addRow([
      `${phase.name}  (${phaseCompleted}/${phaseTotal})`,
    ]);
    sheet.mergeCells(phaseRow.number, 1, phaseRow.number, columns.length);
    phaseRow.height = 26;
    const phaseCell = phaseRow.getCell(1);
    phaseCell.fill = PHASE_BLUE;
    phaseCell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    phaseCell.alignment = { horizontal: "left", vertical: "middle" };
    phaseCell.border = THIN_BORDER;

    if (phase.tasks.length === 0) {
      const emptyRow = sheet.addRow(["", "Chưa có task"]);
      emptyRow.getCell(2).font = { italic: true, color: { argb: "FF7F7F7F" } };
      emptyRow.getCell(2).alignment = LEFT_CENTER;
      emptyRow.eachCell((cell) => {
        cell.border = THIN_BORDER;
      });
      continue;
    }

    for (const task of phase.tasks) {
      globalIndex += 1;

      const formatDate = (d: string | null) =>
        d ? new Date(d).toLocaleDateString("vi-VN") : "—";

      const row = sheet.addRow([
        globalIndex,
        task.title,
        task.department ?? "—",
        task.assigneeName ?? "Chưa gán",
        formatDate(task.plannedStart),
        formatDate(task.deadline),
        TASK_PRIORITY_LABELS[task.priority as TaskPriority] ?? task.priority,
        TASK_STATUS_LABELS[task.effectiveStatus as TaskStatus] ?? task.effectiveStatus,
        task.note ?? "",
      ]);

      row.height = 22;

      // Style every cell: centered + bordered
      row.eachCell((cell, colNumber) => {
        cell.border = THIN_BORDER;
        // "Công việc" and "Ghi chú" columns align left for readability
        cell.alignment = colNumber === 2 || colNumber === 9 ? LEFT_CENTER : CENTER;
        cell.font = { size: 11 };
      });

      // Priority cell color coding
      const priorityCell = row.getCell(7);
      const priorityColorMap: Record<string, { bg: string; fg: string }> = {
        high: { bg: "FFFEE2E2", fg: "FFEE0033" },
        medium: { bg: "FFFFFBEB", fg: "FFB45309" },
        low: { bg: "FFF1F5F9", fg: "FF64748B" },
      };
      const pColors = priorityColorMap[task.priority];
      if (pColors) {
        priorityCell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: pColors.bg },
        };
        priorityCell.font = { bold: true, size: 11, color: { argb: pColors.fg } };
      }

      // Status cell color coding
      const statusCell = row.getCell(8);
      const statusColorMap: Record<string, { bg: string; fg: string }> = {
        not_started: { bg: "FFF1F5F9", fg: "FF475569" },
        in_progress: { bg: "FFE0F2FE", fg: "FF0369A1" },
        pending_approval: { bg: "FFFFF7ED", fg: "FFC2410C" },
        completed: { bg: "FFD1FAE5", fg: "FF047857" },
        overdue: { bg: "FFEE0033", fg: "FFFFFFFF" },
      };
      const colors = statusColorMap[task.effectiveStatus];
      if (colors) {
        statusCell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: colors.bg },
        };
        statusCell.font = { bold: true, size: 11, color: { argb: colors.fg } };
      }

      // Alternate row shading (light gray for even rows)
      if (globalIndex % 2 === 0) {
        row.eachCell((cell) => {
          if (!cell.fill || (cell.fill as ExcelJS.FillPattern).fgColor?.argb === undefined) {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FFF5F5F5" },
            };
          }
        });
      }
    }
  }

  // ========== SHEET 2: THỐNG KÊ & BIỂU ĐỒ ==========
  const statsSheet = workbook.addWorksheet("Thống kê");

  // --- Bảng 1: Thống kê theo trạng thái (bắt đầu từ A1) ---
  const statusCounts: Record<string, number> = {
    not_started: 0,
    in_progress: 0,
    pending_approval: 0,
    completed: 0,
    overdue: 0,
  };
  for (const t of allTasks) {
    const eff = t.effectiveStatus as string;
    if (eff in statusCounts) statusCounts[eff] += 1;
  }

  const statusDataStartRow = 1;
  statsSheet.getColumn(1).width = 22;
  statsSheet.getColumn(2).width = 14;

  const statusHeader = statsSheet.getRow(statusDataStartRow);
  statusHeader.getCell(1).value = "Trạng thái";
  statusHeader.getCell(2).value = "Số lượng";
  statusHeader.eachCell((cell) => {
    cell.fill = VIETTEL_RED;
    cell.font = WHITE_BOLD;
    cell.alignment = CENTER;
    cell.border = THIN_BORDER;
  });

  const statusEntries = Object.entries(statusCounts);
  statusEntries.forEach(([key, count], i) => {
    const row = statsSheet.getRow(statusDataStartRow + 1 + i);
    row.getCell(1).value = TASK_STATUS_LABELS[key as TaskStatus] ?? key;
    row.getCell(2).value = count;
    row.eachCell((cell) => {
      cell.border = THIN_BORDER;
      cell.alignment = CENTER;
      cell.font = { size: 11 };
    });
  });

  // --- Bảng 2: Tiến độ theo giai đoạn (bắt đầu từ D1) ---
  statsSheet.getColumn(4).width = 30;
  statsSheet.getColumn(5).width = 14;
  statsSheet.getColumn(6).width = 14;
  statsSheet.getColumn(7).width = 14;

  const phaseDataStartRow = 1;
  const phaseHeader = statsSheet.getRow(phaseDataStartRow);
  phaseHeader.getCell(4).value = "Giai đoạn";
  phaseHeader.getCell(5).value = "Tổng task";
  phaseHeader.getCell(6).value = "Hoàn thành";
  phaseHeader.getCell(7).value = "% Hoàn thành";
  [4, 5, 6, 7].forEach((col) => {
    const cell = phaseHeader.getCell(col);
    cell.fill = PHASE_BLUE;
    cell.font = WHITE_BOLD;
    cell.alignment = CENTER;
    cell.border = THIN_BORDER;
  });

  project.phases.forEach((phase, i) => {
    const total = phase.tasks.length;
    const done = phase.tasks.filter((t) => t.status === "completed").length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    const row = statsSheet.getRow(phaseDataStartRow + 1 + i);
    row.getCell(4).value = phase.name;
    row.getCell(5).value = total;
    row.getCell(6).value = done;
    row.getCell(7).value = `${pct}%`;
    [4, 5, 6, 7].forEach((col) => {
      const cell = row.getCell(col);
      cell.border = THIN_BORDER;
      cell.alignment = col === 4 ? LEFT_CENTER : CENTER;
      cell.font = { size: 11 };
    });
  });

  // --- Bảng 3: Thống kê theo ưu tiên (bắt đầu từ I1) ---
  const priorityCounts: Record<string, number> = { low: 0, medium: 0, high: 0 };
  for (const t of allTasks) {
    const p = t.priority as string;
    if (p in priorityCounts) priorityCounts[p] += 1;
  }

  statsSheet.getColumn(9).width = 18;
  statsSheet.getColumn(10).width = 14;

  const prioDataStartRow = 1;
  const prioHeader = statsSheet.getRow(prioDataStartRow);
  prioHeader.getCell(9).value = "Mức ưu tiên";
  prioHeader.getCell(10).value = "Số lượng";
  [9, 10].forEach((col) => {
    const cell = prioHeader.getCell(col);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFB45309" } };
    cell.font = WHITE_BOLD;
    cell.alignment = CENTER;
    cell.border = THIN_BORDER;
  });

  const prioEntries = Object.entries(priorityCounts);
  prioEntries.forEach(([key, count], i) => {
    const row = statsSheet.getRow(prioDataStartRow + 1 + i);
    row.getCell(9).value = TASK_PRIORITY_LABELS[key as TaskPriority] ?? key;
    row.getCell(10).value = count;
    row.eachCell((cell, colNumber) => {
      if (colNumber >= 9) {
        cell.border = THIN_BORDER;
        cell.alignment = CENTER;
        cell.font = { size: 11 };
      }
    });
  });

  // ---------- Generate buffer ----------
  let buffer = Buffer.from(await workbook.xlsx.writeBuffer());

  // ---------- Inject native Excel charts via chartsheet ----------
  const { addCharts } = await import("chartsheet");

  const statusRowEnd = statusDataStartRow + statusEntries.length;
  const phaseRowEnd = phaseDataStartRow + project.phases.length;
  const prioRowEnd = prioDataStartRow + prioEntries.length;

  const charts = [
    // Biểu đồ tròn: phân bổ trạng thái
    {
      type: "pie" as const,
      title: "Phân bổ trạng thái task",
      sheet: "Thống kê",
      categories: `'Thống kê'!$A$${statusDataStartRow + 1}:$A$${statusRowEnd}`,
      series: [
        {
          name: "Số lượng",
          ref: `'Thống kê'!$B$${statusDataStartRow + 1}:$B$${statusRowEnd}`,
        },
      ],
      anchor: { col: 0, row: statusRowEnd + 1 },
      width: 480,
      height: 320,
      dataLabels: true,
      legend: "r" as const,
    },
    // Biểu đồ cột: tiến độ theo giai đoạn
    {
      type: "column" as const,
      title: "Tiến độ theo giai đoạn",
      sheet: "Thống kê",
      categories: `'Thống kê'!$D$${phaseDataStartRow + 1}:$D$${phaseRowEnd}`,
      series: [
        {
          name: "Tổng task",
          ref: `'Thống kê'!$E$${phaseDataStartRow + 1}:$E$${phaseRowEnd}`,
          colour: "2B579A",
        },
        {
          name: "Hoàn thành",
          ref: `'Thống kê'!$F$${phaseDataStartRow + 1}:$F$${phaseRowEnd}`,
          colour: "047857",
        },
      ],
      anchor: { col: 3, row: statusRowEnd + 1 },
      width: 560,
      height: 320,
      dataLabels: true,
      legend: "b" as const,
    },
    // Biểu đồ doughnut: phân bổ ưu tiên
    {
      type: "doughnut" as const,
      title: "Phân bổ mức ưu tiên",
      sheet: "Thống kê",
      categories: `'Thống kê'!$I$${prioDataStartRow + 1}:$I$${prioRowEnd}`,
      series: [
        {
          name: "Số lượng",
          ref: `'Thống kê'!$J$${prioDataStartRow + 1}:$J$${prioRowEnd}`,
        },
      ],
      anchor: { col: 8, row: statusRowEnd + 1 },
      width: 420,
      height: 320,
      dataLabels: true,
      legend: "r" as const,
    },
  ];

  try {
    buffer = Buffer.from(await addCharts(buffer, charts));
  } catch (chartError) {
    // Nếu chartsheet lỗi, vẫn xuất file Excel không có biểu đồ (data tables vẫn có)
    console.error("chartsheet: lỗi inject biểu đồ —", chartError);
  }

  // ---------- Respond ----------
  const safeName = project.name.replace(/[^a-zA-Z0-9À-ỹ\s-]/g, "").trim();
  const fileName = `Bao-cao-tien-do_${safeName}.xlsx`;

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    },
  });
}

