import 'dart:convert';

enum NoteType { video, audio, upload, text }

class Note {
  final String id;
  final String title;
  final NoteType type;
  final DateTime createdAt;
  final String? duration;
  final String? content;
  final List<String> tags;
  final bool isNew;

  Note({
    required this.id,
    required this.title,
    required this.type,
    required this.createdAt,
    this.duration,
    this.content,
    this.tags = const [],
    this.isNew = false,
  });

  Note copyWith({
    String? id,
    String? title,
    NoteType? type,
    DateTime? createdAt,
    String? duration,
    String? content,
    List<String>? tags,
    bool? isNew,
  }) {
    return Note(
      id: id ?? this.id,
      title: title ?? this.title,
      type: type ?? this.type,
      createdAt: createdAt ?? this.createdAt,
      duration: duration ?? this.duration,
      content: content ?? this.content,
      tags: tags ?? this.tags,
      isNew: isNew ?? this.isNew,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'type': type.name,
        'createdAt': createdAt.toIso8601String(),
        'duration': duration,
        'content': content,
        'tags': tags,
        'isNew': isNew,
      };

  factory Note.fromJson(Map<String, dynamic> json) => Note(
        id: json['id'],
        title: json['title'],
        type: NoteType.values.firstWhere((e) => e.name == json['type'],
            orElse: () => NoteType.text),
        createdAt: DateTime.parse(json['createdAt']),
        duration: json['duration'],
        content: json['content'],
        tags: List<String>.from(json['tags'] ?? []),
        isNew: json['isNew'] ?? false,
      );

  String toJsonString() => jsonEncode(toJson());
}
