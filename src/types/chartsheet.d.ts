declare module "chartsheet" {
  interface ChartSeries {
    name?: string;
    nameRef?: string;
    ref: string;
    colour?: string;
  }

  interface ChartSpec {
    type?: "bar" | "column" | "line" | "pie" | "doughnut" | "area" | "scatter" | "radar";
    title?: string;
    sheet?: string;
    categories?: string;
    series: ChartSeries[];
    anchor?: { col: number; row: number };
    width?: number;
    height?: number;
    stacked?: boolean;
    horizontal?: boolean;
    dataLabels?: boolean;
    legend?: "r" | "l" | "t" | "b" | false;
    numberFormat?: string;
    gridlines?: boolean;
    xTitle?: string;
    yTitle?: string;
  }

  export function addChart(buffer: Buffer | ArrayBuffer, spec: ChartSpec): Promise<Buffer>;
  export function addCharts(buffer: Buffer | ArrayBuffer, specs: ChartSpec[]): Promise<Buffer>;
}
