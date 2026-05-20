import 'package:flutter/material.dart';
import 'app_colors.dart';

// ── ENUM ──────────────────────────────────────────────────────────────────────

enum DateFilter { today, thisWeek, thisMonth }

// ── UTILIDAD DE PARSEO Y FILTRADO ─────────────────────────────────────────────

/// Parsea [dateStr] soportando los formatos YYYY-MM-DD, DD-MM-YYYY,
/// YYYY/MM/DD y DD/MM/YYYY.
DateTime? parseDateFlexible(String dateStr) {
  try {
    if (dateStr.contains('-')) {
      final parts = dateStr.split('-');
      return parts[0].length == 4
          ? DateTime.parse(dateStr)
          : DateTime(int.parse(parts[2]), int.parse(parts[1]), int.parse(parts[0]));
    } else if (dateStr.contains('/')) {
      final parts = dateStr.split('/');
      return parts[0].length == 4
          ? DateTime(int.parse(parts[0]), int.parse(parts[1]), int.parse(parts[2]))
          : DateTime(int.parse(parts[2]), int.parse(parts[1]), int.parse(parts[0]));
    }
    return DateTime.parse(dateStr);
  } catch (_) {
    return null;
  }
}

/// Devuelve `true` si [dateStr] cae dentro del rango definido por [filter].
bool matchesDateFilter(String dateStr, DateFilter filter) {
  final routeDate = parseDateFlexible(dateStr);
  if (routeDate == null) return filter == DateFilter.thisMonth;

  final now = DateTime.now();
  final todayOnly    = DateTime(now.year, now.month, now.day);
  final routeDateOnly = DateTime(routeDate.year, routeDate.month, routeDate.day);

  switch (filter) {
    case DateFilter.today:
      return routeDateOnly.isAtSameMomentAs(todayOnly);

    case DateFilter.thisWeek:
      final maxDate = todayOnly.add(const Duration(days: 7));
      return !routeDateOnly.isBefore(todayOnly) && !routeDateOnly.isAfter(maxDate);

    case DateFilter.thisMonth:
      final maxDate = todayOnly.add(const Duration(days: 30));
      return !routeDateOnly.isBefore(todayOnly) && !routeDateOnly.isAfter(maxDate);
  }
}

// ── WIDGET ────────────────────────────────────────────────────────────────────

class DateFilterChips extends StatelessWidget {
  final DateFilter selectedFilter;
  final ValueChanged<DateFilter> onFilterChanged;

  const DateFilterChips({
    super.key,
    required this.selectedFilter,
    required this.onFilterChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        _buildChip('Hoy', DateFilter.today),
        const SizedBox(width: 10),
        _buildChip('Esta semana', DateFilter.thisWeek),
        const SizedBox(width: 10),
        _buildChip('Este mes', DateFilter.thisMonth),
      ],
    );
  }

  Widget _buildChip(String label, DateFilter filter) {
    final isActive = selectedFilter == filter;
    return GestureDetector(
      onTap: () => onFilterChanged(filter),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: isActive ? AppColors.verdePrimario : AppColors.chipInactivo,
          borderRadius: BorderRadius.circular(20),
          border: isActive ? null : Border.all(color: AppColors.chipBorde),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: isActive ? Colors.white : AppColors.chipTexto,
            fontWeight: isActive ? FontWeight.bold : FontWeight.w500,
            fontSize: 14,
          ),
        ),
      ),
    );
  }
}