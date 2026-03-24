import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/note.dart';
import '../models/tag.dart';
import 'package:flutter/material.dart';
import 'package:uuid/uuid.dart';

class NotesService extends ChangeNotifier {
  static const _notesKey = 'notes';
  static const _tagsKey = 'tags';

  List<Note> _notes = [];
  List<Tag> _tags = [];

  List<Note> get notes => _notes;
  List<Tag> get tags => _tags;

  NotesService() {
    _loadData();
  }

  Future<void> _loadData() async {
    final prefs = await SharedPreferences.getInstance();

    final notesJson = prefs.getStringList(_notesKey) ?? [];
    _notes = notesJson
        .map((s) => Note.fromJson(jsonDecode(s)))
        .toList()
      ..sort((a, b) => b.createdAt.compareTo(a.createdAt));

    final tagsJson = prefs.getStringList(_tagsKey) ?? [];
    _tags = tagsJson.map((s) => Tag.fromJson(jsonDecode(s))).toList();

    notifyListeners();
  }

  Future<void> _saveNotes() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(
      _notesKey,
      _notes.map((n) => jsonEncode(n.toJson())).toList(),
    );
  }

  Future<void> _saveTags() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(
      _tagsKey,
      _tags.map((t) => jsonEncode(t.toJson())).toList(),
    );
  }

  Future<void> addNote(Note note) async {
    _notes.insert(0, note);
    await _saveNotes();
    notifyListeners();
  }

  Future<void> updateNote(Note note) async {
    final index = _notes.indexWhere((n) => n.id == note.id);
    if (index != -1) {
      _notes[index] = note;
      await _saveNotes();
      notifyListeners();
    }
  }

  Future<void> deleteNote(String id) async {
    _notes.removeWhere((n) => n.id == id);
    await _saveNotes();
    notifyListeners();
  }

  Future<void> addTag(String name, Color color) async {
    final tag = Tag(
      id: const Uuid().v4(),
      name: name,
      color: color,
    );
    _tags.add(tag);
    await _saveTags();
    notifyListeners();
  }

  Future<void> deleteTag(String id) async {
    _tags.removeWhere((t) => t.id == id);
    await _saveTags();
    notifyListeners();
  }

  List<Note> search(String query) {
    if (query.isEmpty) return _notes;
    return _notes
        .where((n) => n.title.toLowerCase().contains(query.toLowerCase()))
        .toList();
  }

  List<Note> filterByTag(String tagId) {
    if (tagId.isEmpty) return _notes;
    return _notes.where((n) => n.tags.contains(tagId)).toList();
  }

  void loadSampleData() {
    if (_notes.isNotEmpty) return;
    final now = DateTime.now();
    _notes = [
      Note(
        id: const Uuid().v4(),
        title: 'UX/UI Design Tutorial',
        type: NoteType.video,
        createdAt: now.subtract(const Duration(days: 1)),
        duration: '00:04:59',
        isNew: true,
        tags: [],
      ),
      Note(
        id: const Uuid().v4(),
        title: 'Digital Marketing Journey',
        type: NoteType.audio,
        createdAt: now.subtract(const Duration(days: 3)),
        duration: '00:01:52',
        tags: [],
      ),
      Note(
        id: const Uuid().v4(),
        title: 'Progress in the profession',
        type: NoteType.upload,
        createdAt: now.subtract(const Duration(days: 3)),
        duration: '00:05:12',
        tags: [],
      ),
    ];
    _saveNotes();
    notifyListeners();
  }
}
