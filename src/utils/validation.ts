// Validation and utility functions for the application

/**
 * Validates Turkish TC Identity Number
 * @param tcNo - 11 digit TC number as string
 * @returns true if valid, false otherwise
 */
export const validateTCNo = (tcNo: string): boolean => {
    // Remove any whitespace
    const cleaned = tcNo.replace(/\s/g, '');

    // Must be exactly 11 digits
    if (!/^\d{11}$/.test(cleaned)) return false;

    // First digit cannot be 0
    if (cleaned[0] === '0') return false;

    // Apply Turkish TC No algorithm
    const digits = cleaned.split('').map(Number);

    // 10th digit check
    const sum10 = ((digits[0] + digits[2] + digits[4] + digits[6] + digits[8]) * 7 -
        (digits[1] + digits[3] + digits[5] + digits[7])) % 10;
    if (sum10 !== digits[9]) return false;

    // 11th digit check
    const sum11 = digits.slice(0, 10).reduce((a, b) => a + b, 0) % 10;
    if (sum11 !== digits[10]) return false;

    return true;
};

/**
 * Validates and formats Turkish phone number
 * @param phone - Phone number in various formats
 * @returns formatted phone or null if invalid
 */
export const validateAndFormatPhone = (phone: string): string | null => {
    // Remove all non-digits
    const cleaned = phone.replace(/\D/g, '');

    // Remove leading 0 or 90
    let normalized = cleaned;
    if (normalized.startsWith('90')) {
        normalized = normalized.substring(2);
    } else if (normalized.startsWith('0')) {
        normalized = normalized.substring(1);
    }

    // Must be exactly 10 digits and start with 5
    if (!/^5\d{9}$/.test(normalized)) return null;

    // Format as: 5XX XXX XX XX
    return `${normalized.substring(0, 3)} ${normalized.substring(3, 6)} ${normalized.substring(6, 8)} ${normalized.substring(8, 10)}`;
};

/**
 * Gets WhatsApp URL for Turkish phone number
 * @param phone - Phone number
 * @returns WhatsApp URL or null
 */
export const getWhatsAppURL = (phone: string): string | null => {
    const cleaned = phone.replace(/\D/g, '');
    let normalized = cleaned;

    if (normalized.startsWith('90')) {
        normalized = normalized.substring(2);
    } else if (normalized.startsWith('0')) {
        normalized = normalized.substring(1);
    }

    if (!/^5\d{9}$/.test(normalized)) return null;

    return `https://wa.me/90${normalized}`;
};

/**
 * Validates email format
 * @param email - Email address
 * @returns true if valid
 */
export const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
};

/**
 * Sanitizes user input to prevent XSS
 * @param input - User input string
 * @returns sanitized string
 */
export const sanitizeInput = (input: string): string => {
    return input
        .trim()
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
};

/**
 * Checks if a date is in the future
 * @param dateString - Date in YYYY-MM-DD format
 * @returns true if date is in the future
 */
export const isFutureDate = (dateString: string): boolean => {
    const selectedDate = new Date(dateString + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selectedDate > today;
};

/**
 * Formats a date for display in Turkish locale
 * @param date - Date object or timestamp
 * @returns formatted date string
 */
export const formatDateTR = (date: Date | number): string => {
    const d = typeof date === 'number' ? new Date(date) : date;
    return d.toLocaleDateString('tr-TR');
};

/**
 * Returns today's date as YYYY-MM-DD, adjusted for local timezone
 * (avoids the UTC offset bug of `new Date().toISOString()`)
 * @returns date string in YYYY-MM-DD format
 */
export const getLocalDateISO = (): string => {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localDate = new Date(today.getTime() - (offset * 60000));
    return localDate.toISOString().split('T')[0];
};

/**
 * Formats a time for display in Turkish locale
 * @param date - Date object or timestamp
 * @returns formatted time string
 */
export const formatTimeTR = (date: Date | number): string => {
    const d = typeof date === 'number' ? new Date(date) : date;
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
};
