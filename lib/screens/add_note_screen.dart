import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:uuid/uuid.dart';
import '../models/note.dart';
import '../services/notes_service.dart';

class AddNoteScreen extends StatefulWidget {
  final Note? note;

  const AddNoteScreen({super.key, this.note});

  @override
  State<AddNoteScreen> createState() => _AddNoteScreenState();
}

class _AddNoteScreenState extends State<AddNoteScreen> {
  final _titleController = TextEditingController();
  final _contentController = TextEditingController();
  NoteType _selectedType = NoteType.text;
  List<String> _selectedTags = [];

  @override
  void initState() {
    super.initState();
    if (widget.note != null) {
      _titleController.text = widget.note!.title;
      _contentController.text = widget.note!.content ?? '';
      _selectedType = widget.note!.type;
      _selectedTags = List.from(widget.note!.tags);
    }
  }

  @override
  void dispose() {
    _titleController.dispose();
    _contentController.dispose();
    super.dispose();
  }

  void _save() {
    if (_titleController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Lütfen bir başlık girin')),
      );
      return;
    }

    final service = context.read<NotesService>();

    if (widget.note != null) {
      service.updateNote(widget.note!.copyWith(
        title: _titleController.text.trim(),
        content: _contentController.text.trim(),
        type: _selectedType,
        tags: _selectedTags,
        isNew: false,
      ));
    } else {
      service.addNote(Note(
        id: const Uuid().v4(),
        title: _titleController.text.trim(),
        type: _selectedType,
        createdAt: DateTime.now(),
        content: _contentController.text.trim(),
        tags: _selectedTags,
        isNew: true,
      ));
    }

    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF5F5F7),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded,
              color: Color(0xFF1A1A2E), size: 20),
          onPressed: () => Navigator.pop(context),
        ),
        title: Text(
          widget.note != null ? 'Notu Düzenle' : 'Yeni Not',
          style: const TextStyle(
            color: Color(0xFF1A1A2E),
            fontWeight: FontWeight.w700,
            fontSize: 18,
          ),
        ),
        actions: [
          TextButton(
            onPressed: _save,
            child: const Text(
              'Kaydet',
              style: TextStyle(
                color: Color(0xFF3B5BDB),
                fontWeight: FontWeight.w600,
                fontSize: 15,
              ),
            ),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Note Type Selector
            const Text(
              'Not Türü',
              style: TextStyle(
                fontWeight: FontWeight.w600,
                color: Color(0xFF555555),
                fontSize: 14,
              ),
            ),
            const SizedBox(height: 10),
            Row(
              children: NoteType.values.map((type) {
                final isSelected = _selectedType == type;
                return Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _selectedType = type),
                    child: Container(
                      margin: const EdgeInsets.only(right: 8),
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: BoxDecoration(
                        color: isSelected
                            ? const Color(0xFF3B5BDB)
                            : Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: isSelected
                              ? const Color(0xFF3B5BDB)
                              : const Color(0xFFE0E0E0),
                        ),
                      ),
                      child: Column(
                        children: [
                          Icon(
                            _typeIcon(type),
                            color: isSelected
                                ? Colors.white
                                : const Color(0xFF888888),
                            size: 20,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            _typeLabel(type),
                            style: TextStyle(
                              fontSize: 10,
                              color: isSelected
                                  ? Colors.white
                                  : const Color(0xFF888888),
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),

            const SizedBox(height: 20),

            // Title
            const Text(
              'Başlık',
              style: TextStyle(
                fontWeight: FontWeight.w600,
                color: Color(0xFF555555),
                fontSize: 14,
              ),
            ),
            const SizedBox(height: 8),
            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.04),
                    blurRadius: 6,
                  ),
                ],
              ),
              child: TextField(
                controller: _titleController,
                decoration: InputDecoration(
                  hintText: 'Not başlığı girin...',
                  hintStyle: const TextStyle(color: Color(0xFFBBBBBB)),
                  border: InputBorder.none,
                  contentPadding: const EdgeInsets.all(16),
                ),
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w500,
                  color: Color(0xFF1A1A2E),
                ),
              ),
            ),

            const SizedBox(height: 20),

            // Content
            const Text(
              'İçerik',
              style: TextStyle(
                fontWeight: FontWeight.w600,
                color: Color(0xFF555555),
                fontSize: 14,
              ),
            ),
            const SizedBox(height: 8),
            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.04),
                    blurRadius: 6,
                  ),
                ],
              ),
              child: TextField(
                controller: _contentController,
                maxLines: 6,
                decoration: InputDecoration(
                  hintText: 'Notunuzu buraya yazın...',
                  hintStyle: const TextStyle(color: Color(0xFFBBBBBB)),
                  border: InputBorder.none,
                  contentPadding: const EdgeInsets.all(16),
                ),
                style: const TextStyle(
                  fontSize: 14,
                  color: Color(0xFF1A1A2E),
                ),
              ),
            ),

            const SizedBox(height: 20),

            // Tags
            Consumer<NotesService>(
              builder: (context, service, _) {
                if (service.tags.isEmpty) return const SizedBox.shrink();
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Etiketler',
                      style: TextStyle(
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF555555),
                        fontSize: 14,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: service.tags.map((tag) {
                        final isSelected = _selectedTags.contains(tag.id);
                        return GestureDetector(
                          onTap: () {
                            setState(() {
                              if (isSelected) {
                                _selectedTags.remove(tag.id);
                              } else {
                                _selectedTags.add(tag.id);
                              }
                            });
                          },
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 14, vertical: 8),
                            decoration: BoxDecoration(
                              color: isSelected
                                  ? tag.color
                                  : tag.color.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              tag.name,
                              style: TextStyle(
                                color:
                                    isSelected ? Colors.white : tag.color,
                                fontWeight: FontWeight.w500,
                                fontSize: 13,
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 20),
                  ],
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  IconData _typeIcon(NoteType type) {
    switch (type) {
      case NoteType.video:
        return Icons.play_arrow_rounded;
      case NoteType.audio:
        return Icons.mic_none_rounded;
      case NoteType.upload:
        return Icons.upload_rounded;
      case NoteType.text:
        return Icons.notes_rounded;
    }
  }

  String _typeLabel(NoteType type) {
    switch (type) {
      case NoteType.video:
        return 'Video';
      case NoteType.audio:
        return 'Ses';
      case NoteType.upload:
        return 'Dosya';
      case NoteType.text:
        return 'Metin';
    }
  }
}
