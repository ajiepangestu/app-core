export declare function capitalize(str: string): string;
export declare function capitalizeWords(str: string): string;
export declare function toTitleCase(str: string): string;
export declare function toCamelCase(str: string): string;
export declare function toSnakeCase(str: string): string;
export declare function toKebabCase(str: string): string;
/**
 * Format license plate to typical Indonesian style: Prefix(Letters) Numbers Suffix(Letters)
 * e.g., 'B1234XYZ' -> 'B 1234 XYZ', 'B1234XYZ-2' -> 'B 1234 XYZ-2'
 */
export declare function formatLicensePlate(plate: any): string;
/**
 * Clean license plate before sending to backend (remove spaces, uppercase, preserve hyphens)
 * e.g., 'B 1234 XYZ' -> 'B1234XYZ', 'B 1234 XYZ-2' -> 'B1234XYZ-2'
 */
export declare function unformatLicensePlate(plate: any): string;
export interface UserLike {
    first_name?: string;
    last_name?: string;
    username?: string;
}
/**
 * Extract full name or username from user object.
 * Returns fallback (default '-') if user object is nil or empty.
 */
export declare function getUserFullName(user?: UserLike | null, fallback?: string): string;
/**
 * Format an SF disbursement ID and date into a formal document reference number.
 * e.g., (12, '2026-09-10') -> 'SF-20260910-000012'
 */
export declare function formatSFNumber(id?: number | string | null, date?: string | Date | null): string;
export interface StockUnitLike {
    brand_name?: string;
    brand?: {
        name?: string;
    };
    series?: string;
    year?: number | string;
    license_plate?: string;
}
/**
 * Format stock unit details into a clean descriptive label.
 * Handles both flat (e.g. brand_name) and nested (e.g. brand.name) relations.
 *
 * @example
 * formatStockUnitLabel({ brand_name: 'Toyota', series: 'Avanza 1.3 G', year: 2021 })
 * // 'Toyota Avanza 1.3 G (2021)'
 * formatStockUnitLabel({ brand: { name: 'Honda' }, series: 'HR-V', license_plate: 'B1234XYZ' }, { includePlate: true })
 * // 'B 1234 XYZ - Honda HR-V'
 */
export declare function formatStockUnitLabel(unit?: StockUnitLike | null, options?: {
    includePlate?: boolean;
    includeYear?: boolean;
    fallback?: string;
}): string;
