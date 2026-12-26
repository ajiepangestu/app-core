export declare const MONTH_OPTIONS: readonly [{
    readonly value: 1;
    readonly label: "Januari";
}, {
    readonly value: 2;
    readonly label: "Februari";
}, {
    readonly value: 3;
    readonly label: "Maret";
}, {
    readonly value: 4;
    readonly label: "April";
}, {
    readonly value: 5;
    readonly label: "Mei";
}, {
    readonly value: 6;
    readonly label: "Juni";
}, {
    readonly value: 7;
    readonly label: "Juli";
}, {
    readonly value: 8;
    readonly label: "Agustus";
}, {
    readonly value: 9;
    readonly label: "September";
}, {
    readonly value: 10;
    readonly label: "Oktober";
}, {
    readonly value: 11;
    readonly label: "November";
}, {
    readonly value: 12;
    readonly label: "Desember";
}];
export declare const MONTH_SHORT_NAMES: readonly ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export declare const MONTH_FULL_NAMES: readonly ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export declare function getMonthName(month: number, short?: boolean): string;
export declare function getCurrentYear(): number;
export declare function getYearOptions(startYear?: number, endYear?: number): number[];
