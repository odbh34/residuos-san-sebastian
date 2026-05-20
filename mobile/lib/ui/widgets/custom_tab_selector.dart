import 'package:flutter/material.dart';
import '../shared/app_colors.dart';

class CustomTabSelector extends StatelessWidget {
  final int currentTabIndex;
  final ValueChanged<int> onTabSelected;
  final List<String> tabs;
  final List<IconData> icons;

  const CustomTabSelector({
    super.key,
    required this.currentTabIndex,
    required this.onTabSelected,
    required this.tabs,
    required this.icons,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: const Color(0xFFE8EFEA),
        borderRadius: BorderRadius.circular(30),
        border: Border.all(color: const Color(0xFFD8E2DC)),
      ),
      child: Row(
        children: List.generate(
          tabs.length,
          (index) => Expanded(
            child: _buildTabItem(icons[index], tabs[index], index),
          ),
        ),
      ),
    );
  }

  Widget _buildTabItem(IconData icon, String label, int index) {
    final isSelected = currentTabIndex == index;
    return GestureDetector(
      onTap: () => onTabSelected(index),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          color: isSelected ? AppColors.verdePrimario : Colors.transparent,
          borderRadius: BorderRadius.circular(25),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              icon,
              size: 20,
              color: isSelected ? Colors.white : const Color(0xFF5F6368),
            ),
            const SizedBox(width: 8),
            Text(
              label,
              style: TextStyle(
                fontWeight: FontWeight.w600,
                color: isSelected ? Colors.white : const Color(0xFF5F6368),
              ),
            ),
          ],
        ),
      ),
    );
  }
}