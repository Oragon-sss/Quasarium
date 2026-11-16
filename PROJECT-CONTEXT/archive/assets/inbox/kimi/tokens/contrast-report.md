# Контраст дизайн-системы

Дата: 2026-09-13. Расчёт относительной яркости sRGB и альфа-композиции без учёта размытия. Белый фон — верхняя граница яркости SDR. Проверены текст, границы и фокус на обеих панелях во всех основных состояниях. Не является аудитом всего приложения.

| Пара | Контраст | Минимум | Итог |
|---|---:|---:|---|
| text-primary / panel panel-bg / default / #07030F | 18.04:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / default / #07030F | 9.40:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / default / #07030F | 11.29:1 | 4.5:1 | PASS |
| control-border / panel-bg / default / #07030F | 9.40:1 | 3:1 | PASS |
| focus-ring / panel-bg / default / #07030F | 11.29:1 | 3:1 | PASS |
| selected-border / panel-bg / default / #07030F | 7.62:1 | 3:1 | PASS |
| text-primary / panel panel-bg / hover / #07030F | 16.64:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / hover / #07030F | 8.67:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / hover / #07030F | 10.41:1 | 4.5:1 | PASS |
| control-border / panel-bg / hover / #07030F | 8.67:1 | 3:1 | PASS |
| focus-ring / panel-bg / hover / #07030F | 10.41:1 | 3:1 | PASS |
| selected-border / panel-bg / hover / #07030F | 7.03:1 | 3:1 | PASS |
| text-primary / panel panel-bg / selected / #07030F | 15.74:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / selected / #07030F | 8.20:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / selected / #07030F | 9.85:1 | 4.5:1 | PASS |
| control-border / panel-bg / selected / #07030F | 8.20:1 | 3:1 | PASS |
| focus-ring / panel-bg / selected / #07030F | 9.85:1 | 3:1 | PASS |
| selected-border / panel-bg / selected / #07030F | 6.65:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / default / #07030F | 18.00:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / default / #07030F | 9.38:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / default / #07030F | 11.26:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / default / #07030F | 9.38:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / default / #07030F | 11.26:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / default / #07030F | 7.60:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / hover / #07030F | 16.59:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / hover / #07030F | 8.65:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / hover / #07030F | 10.38:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / hover / #07030F | 8.65:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / hover / #07030F | 10.38:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / hover / #07030F | 7.00:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / selected / #07030F | 15.68:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / selected / #07030F | 8.17:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / selected / #07030F | 9.81:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / selected / #07030F | 8.17:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / selected / #07030F | 9.81:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / selected / #07030F | 6.62:1 | 3:1 | PASS |
| text-primary / panel panel-bg / default / #FF7A18 | 15.66:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / default / #FF7A18 | 8.16:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / default / #FF7A18 | 9.80:1 | 4.5:1 | PASS |
| control-border / panel-bg / default / #FF7A18 | 8.16:1 | 3:1 | PASS |
| focus-ring / panel-bg / default / #FF7A18 | 9.80:1 | 3:1 | PASS |
| selected-border / panel-bg / default / #FF7A18 | 6.61:1 | 3:1 | PASS |
| text-primary / panel panel-bg / hover / #FF7A18 | 13.87:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / hover / #FF7A18 | 7.23:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / hover / #FF7A18 | 8.68:1 | 4.5:1 | PASS |
| control-border / panel-bg / hover / #FF7A18 | 7.23:1 | 3:1 | PASS |
| focus-ring / panel-bg / hover / #FF7A18 | 8.68:1 | 3:1 | PASS |
| selected-border / panel-bg / hover / #FF7A18 | 5.86:1 | 3:1 | PASS |
| text-primary / panel panel-bg / selected / #FF7A18 | 12.94:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / selected / #FF7A18 | 6.75:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / selected / #FF7A18 | 8.10:1 | 4.5:1 | PASS |
| control-border / panel-bg / selected / #FF7A18 | 6.75:1 | 3:1 | PASS |
| focus-ring / panel-bg / selected / #FF7A18 | 8.10:1 | 3:1 | PASS |
| selected-border / panel-bg / selected / #FF7A18 | 5.46:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / default / #FF7A18 | 17.34:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / default / #FF7A18 | 9.04:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / default / #FF7A18 | 10.85:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / default / #FF7A18 | 9.04:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / default / #FF7A18 | 10.85:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / default / #FF7A18 | 7.32:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / hover / #FF7A18 | 15.73:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / hover / #FF7A18 | 8.20:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / hover / #FF7A18 | 9.84:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / hover / #FF7A18 | 8.20:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / hover / #FF7A18 | 9.84:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / hover / #FF7A18 | 6.64:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / selected / #FF7A18 | 14.78:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / selected / #FF7A18 | 7.71:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / selected / #FF7A18 | 9.25:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / selected / #FF7A18 | 7.71:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / selected / #FF7A18 | 9.25:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / selected / #FF7A18 | 6.24:1 | 3:1 | PASS |
| text-primary / panel panel-bg / default / #FFB45A | 14.86:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / default / #FFB45A | 7.74:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / default / #FFB45A | 9.30:1 | 4.5:1 | PASS |
| control-border / panel-bg / default / #FFB45A | 7.74:1 | 3:1 | PASS |
| focus-ring / panel-bg / default / #FFB45A | 9.30:1 | 3:1 | PASS |
| selected-border / panel-bg / default / #FFB45A | 6.27:1 | 3:1 | PASS |
| text-primary / panel panel-bg / hover / #FFB45A | 13.14:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / hover / #FFB45A | 6.85:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / hover / #FFB45A | 8.22:1 | 4.5:1 | PASS |
| control-border / panel-bg / hover / #FFB45A | 6.85:1 | 3:1 | PASS |
| focus-ring / panel-bg / hover / #FFB45A | 8.22:1 | 3:1 | PASS |
| selected-border / panel-bg / hover / #FFB45A | 5.55:1 | 3:1 | PASS |
| text-primary / panel panel-bg / selected / #FFB45A | 12.27:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / selected / #FFB45A | 6.39:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / selected / #FFB45A | 7.68:1 | 4.5:1 | PASS |
| control-border / panel-bg / selected / #FFB45A | 6.39:1 | 3:1 | PASS |
| focus-ring / panel-bg / selected / #FFB45A | 7.68:1 | 3:1 | PASS |
| selected-border / panel-bg / selected / #FFB45A | 5.18:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / default / #FFB45A | 17.12:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / default / #FFB45A | 8.92:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / default / #FFB45A | 10.71:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / default / #FFB45A | 8.92:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / default / #FFB45A | 10.71:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / default / #FFB45A | 7.23:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / hover / #FFB45A | 15.50:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / hover / #FFB45A | 8.08:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / hover / #FFB45A | 9.70:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / hover / #FFB45A | 8.08:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / hover / #FFB45A | 9.70:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / hover / #FFB45A | 6.54:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / selected / #FFB45A | 14.56:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / selected / #FFB45A | 7.59:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / selected / #FFB45A | 9.11:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / selected / #FFB45A | 7.59:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / selected / #FFB45A | 9.11:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / selected / #FFB45A | 6.15:1 | 3:1 | PASS |
| text-primary / panel panel-bg / default / #B43CFF | 16.25:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / default / #B43CFF | 8.47:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / default / #B43CFF | 10.17:1 | 4.5:1 | PASS |
| control-border / panel-bg / default / #B43CFF | 8.47:1 | 3:1 | PASS |
| focus-ring / panel-bg / default / #B43CFF | 10.17:1 | 3:1 | PASS |
| selected-border / panel-bg / default / #B43CFF | 6.86:1 | 3:1 | PASS |
| text-primary / panel panel-bg / hover / #B43CFF | 14.66:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / hover / #B43CFF | 7.64:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / hover / #B43CFF | 9.18:1 | 4.5:1 | PASS |
| control-border / panel-bg / hover / #B43CFF | 7.64:1 | 3:1 | PASS |
| focus-ring / panel-bg / hover / #B43CFF | 9.18:1 | 3:1 | PASS |
| selected-border / panel-bg / hover / #B43CFF | 6.19:1 | 3:1 | PASS |
| text-primary / panel panel-bg / selected / #B43CFF | 13.77:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / selected / #B43CFF | 7.18:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / selected / #B43CFF | 8.61:1 | 4.5:1 | PASS |
| control-border / panel-bg / selected / #B43CFF | 7.18:1 | 3:1 | PASS |
| focus-ring / panel-bg / selected / #B43CFF | 8.61:1 | 3:1 | PASS |
| selected-border / panel-bg / selected / #B43CFF | 5.81:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / default / #B43CFF | 17.47:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / default / #B43CFF | 9.11:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / default / #B43CFF | 10.93:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / default / #B43CFF | 9.11:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / default / #B43CFF | 10.93:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / default / #B43CFF | 7.38:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / hover / #B43CFF | 15.98:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / hover / #B43CFF | 8.33:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / hover / #B43CFF | 10.00:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / hover / #B43CFF | 8.33:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / hover / #B43CFF | 10.00:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / hover / #B43CFF | 6.75:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / selected / #B43CFF | 15.06:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / selected / #B43CFF | 7.85:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / selected / #B43CFF | 9.42:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / selected / #B43CFF | 7.85:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / selected / #B43CFF | 9.42:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / selected / #B43CFF | 6.36:1 | 3:1 | PASS |
| text-primary / panel panel-bg / default / #FFFFFF | 13.53:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / default / #FFFFFF | 7.05:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / default / #FFFFFF | 8.46:1 | 4.5:1 | PASS |
| control-border / panel-bg / default / #FFFFFF | 7.05:1 | 3:1 | PASS |
| focus-ring / panel-bg / default / #FFFFFF | 8.46:1 | 3:1 | PASS |
| selected-border / panel-bg / default / #FFFFFF | 5.71:1 | 3:1 | PASS |
| text-primary / panel panel-bg / hover / #FFFFFF | 12.02:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / hover / #FFFFFF | 6.27:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / hover / #FFFFFF | 7.52:1 | 4.5:1 | PASS |
| control-border / panel-bg / hover / #FFFFFF | 6.27:1 | 3:1 | PASS |
| focus-ring / panel-bg / hover / #FFFFFF | 7.52:1 | 3:1 | PASS |
| selected-border / panel-bg / hover / #FFFFFF | 5.08:1 | 3:1 | PASS |
| text-primary / panel panel-bg / selected / #FFFFFF | 11.26:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg / selected / #FFFFFF | 5.87:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg / selected / #FFFFFF | 7.05:1 | 4.5:1 | PASS |
| control-border / panel-bg / selected / #FFFFFF | 5.87:1 | 3:1 | PASS |
| focus-ring / panel-bg / selected / #FFFFFF | 7.05:1 | 3:1 | PASS |
| selected-border / panel-bg / selected / #FFFFFF | 4.76:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / default / #FFFFFF | 16.76:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / default / #FFFFFF | 8.73:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / default / #FFFFFF | 10.49:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / default / #FFFFFF | 8.73:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / default / #FFFFFF | 10.49:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / default / #FFFFFF | 7.08:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / hover / #FFFFFF | 15.15:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / hover / #FFFFFF | 7.89:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / hover / #FFFFFF | 9.48:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / hover / #FFFFFF | 7.89:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / hover / #FFFFFF | 9.48:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / hover / #FFFFFF | 6.39:1 | 3:1 | PASS |
| text-primary / panel panel-bg-strong / selected / #FFFFFF | 14.22:1 | 4.5:1 | PASS |
| text-secondary / panel panel-bg-strong / selected / #FFFFFF | 7.41:1 | 4.5:1 | PASS |
| solar-gold / panel panel-bg-strong / selected / #FFFFFF | 8.90:1 | 4.5:1 | PASS |
| control-border / panel-bg-strong / selected / #FFFFFF | 7.41:1 | 3:1 | PASS |
| focus-ring / panel-bg-strong / selected / #FFFFFF | 8.90:1 | 3:1 | PASS |
| selected-border / panel-bg-strong / selected / #FFFFFF | 6.00:1 | 3:1 | PASS |
| CTA label / opaque deep-space | 17.97:1 | 4.5:1 | PASS |

Прежняя панель 72% над белым: вторичный текст 3.92:1. Поэтому рабочая непрозрачность повышена до 88%. Декоративная рамка 14% не служит границей кнопки. Белый текст нельзя класть прямо на оранжевый конец CTA: под надписью используется непрозрачная тёмная подложка. Disabled сохраняет читаемость без общей opacity.
