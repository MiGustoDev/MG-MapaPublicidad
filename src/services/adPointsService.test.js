import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  exportPointsToPdf,
  formatCurrency,
  formatDate,
  getDaysRemainingText,
  getPhysicalStatusLabel,
  getPointStatus,
  getStatusLabel,
} from './adPointsService';

describe('adPointsService helpers', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('getPointStatus', () => {
    it('returns planificada when startDate is in the future', () => {
      expect(getPointStatus({ startDate: '2026-06-20', endDate: '2026-07-20' })).toBe('planificada');
    });

    it('returns vencida when endDate is in the past', () => {
      expect(getPointStatus({ startDate: '2026-05-01', endDate: '2026-06-14' })).toBe('vencida');
    });

    it('returns por_vencer when endDate is today or within 15 days', () => {
      expect(getPointStatus({ endDate: '2026-06-15' })).toBe('por_vencer');
      expect(getPointStatus({ endDate: '2026-06-30' })).toBe('por_vencer');
    });

    it('returns activa when endDate is more than 15 days away or omitted', () => {
      expect(getPointStatus({ endDate: '2026-07-01' })).toBe('activa');
      expect(getPointStatus({ startDate: '2026-06-01' })).toBe('activa');
    });
  });

  describe('getDaysRemainingText', () => {
    it('handles future start dates', () => {
      expect(getDaysRemainingText({ startDate: '2026-06-16' })).toBe('Inicia en 1 día');
      expect(getDaysRemainingText({ startDate: '2026-06-18' })).toBe('Inicia en 3 días');
    });

    it('handles past, today, and future end dates', () => {
      expect(getDaysRemainingText({ endDate: '2026-06-14' })).toBe('Venció hace 1 día');
      expect(getDaysRemainingText({ endDate: '2026-06-15' })).toBe('Vence hoy');
      expect(getDaysRemainingText({ endDate: '2026-06-20' })).toBe('Vence en 5 días');
      expect(getDaysRemainingText({})).toBe('Sin vencimiento');
    });
  });

  describe('formatDate, formatCurrency & labels', () => {
    it('formats YYYY-MM-DD to DD/MM/YYYY', () => {
      expect(formatDate('2026-12-23')).toBe('23/12/2026');
      expect(formatDate('')).toBe('—');
    });

    it('formats ARS currency and handles empty values', () => {
      expect(formatCurrency('')).toBe('—');
      expect(formatCurrency(null)).toBe('—');
      expect(formatCurrency(450000)).toContain('450.000');
    });

    it('returns human labels for statuses and physical status', () => {
      expect(getStatusLabel('activa')).toBe('Activa');
      expect(getStatusLabel('por_vencer')).toBe('Por vencer');
      expect(getStatusLabel('vencida')).toBe('Vencida');
      expect(getStatusLabel('planificada')).toBe('Planificada');
      expect(getPhysicalStatusLabel('luz_apagada')).toBe('Luz apagada');
      expect(getPhysicalStatusLabel('unknown')).toBe('OK / Visible');
    });
  });

  describe('exportPointsToPdf', () => {
    it('escapes HTML characters to prevent XSS', () => {
      let writtenHtml = '';
      const mockWin = {
        document: {
          open: vi.fn(),
          write: vi.fn((html) => {
            writtenHtml = html;
          }),
          close: vi.fn(),
        },
      };
      vi.stubGlobal('window', {
        open: vi.fn(() => mockWin),
      });

      const ok = exportPointsToPdf([
        {
          title: '<script>alert("xss")</script>',
          type: 'Pantalla LED',
          provider: 'Test & Co',
          address: '"Av. Santa Fe"',
          startDate: '2026-06-01',
          endDate: '2026-06-30',
        },
      ]);

      expect(ok).toBe(true);
      expect(writtenHtml).not.toContain('<script>alert("xss")</script>');
      expect(writtenHtml).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
      expect(writtenHtml).toContain('Test &amp; Co');
    });

    it('returns false when popup is blocked', () => {
      vi.stubGlobal('window', {
        open: vi.fn(() => null),
      });
      expect(exportPointsToPdf([])).toBe(false);
    });
  });
});
