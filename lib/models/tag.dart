import 'dart:ui';

class Tag {
  final String id;
  final String name;
  final Color color;

  Tag({
    required this.id,
    required this.name,
    required this.color,
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'color': color.value,
      };

  factory Tag.fromJson(Map<String, dynamic> json) => Tag(
        id: json['id'],
        name: json['name'],
        color: Color(json['color']),
      );
}
