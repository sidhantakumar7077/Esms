import React, { useState, useMemo } from 'react';
import { addHomeworkContent, removeHomeworkAttachment, updateHomeworkContent } from '../api/homework';
import { useToast } from '../components/Toast';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text, TextInput } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import ScreenBackground from '../components/ScreenBackground';
import { launchCamera } from 'react-native-image-picker';
import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import { ArrowLeftIcon } from '../components/Icons';
import { HomeStackParamList } from '../navigation/types';
import { Theme, useTheme } from '../theme/ThemeContext';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<HomeStackParamList, 'CreateHomework'>;

const BLUE = '#0A5CE0';
const TEAL = '#12B5A0';
const INPUT_BORDER = '#CBD6E6';

type Attachment =
  | { id: string; kind: 'image'; uri: string; name: string }
  | { id: string; kind: 'file'; uri: string; name: string; mime?: string; size?: number };

const MAX_ATTACHMENTS = 10;
let nextId = 0;
const newId = () => `att-${Date.now()}-${nextId++}`;

const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
};
const mimeFromName = (name: string) =>
  MIME[name.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream';

const formatSize =(bytes?: number | null) => {
  if (!bytes) {
    return '';
  }
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function CreateHomeworkScreen({ navigation, route }: Props) {
  const t = useTheme();
  const styles = useMemo(() => createStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { subjectName, lessonId, kind, edit } = route.params;
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState(edit?.title ?? '');
  const [description, setDescription] = useState(edit?.description ?? '');
  const [link, setLink] = useState(edit?.link ?? '');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [submitted, setSubmitted] = useState(false);
  // Attachments already on the server (edit mode). Removal is applied when saving.
  const [existing, setExisting] = useState(edit?.attachments ?? []);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const removeExisting = (id: string) => {
    setExisting(list => list.filter(a => a.id !== id));
    setRemovedIds(ids => [...ids, id]);
  };
  const existingImages = existing.filter(a => a.kind === 'image');
  const existingDocs = existing.filter(a => a.kind !== 'image');

  const images = attachments.filter(
    (a): a is Extract<Attachment, { kind: 'image' }> => a.kind === 'image',
  );
  const files = attachments.filter(
    (a): a is Extract<Attachment, { kind: 'file' }> => a.kind === 'file',
  );
  const thumbWidth = (width - 32 - 32 - 12) / 2;

  const remove = (id: string) => setAttachments(list => list.filter(a => a.id !== id));

  const addAttachments = (added: Attachment[]) => {
    setAttachments(list => {
      const room = MAX_ATTACHMENTS - list.length;
      if (added.length > room) {
        Alert.alert('Limit reached', `You can attach up to ${MAX_ATTACHMENTS} files.`);
      }
      return [...list, ...added.slice(0, Math.max(room, 0))];
    });
  };

  const onTakePhoto = async () => {
    try {
      const res = await launchCamera({ mediaType: 'photo', quality: 0.8, saveToPhotos: false });
      if (res.didCancel) {
        return;
      }
      if (res.errorCode) {
        Alert.alert(
          'Camera unavailable',
          res.errorCode === 'permission'
            ? 'Please allow camera access in Settings to take photos.'
            : res.errorMessage ?? 'Could not open the camera.',
        );
        return;
      }
      const photos = (res.assets ?? [])
        .filter(a => !!a.uri)
        .map<Attachment>(a => ({
          id: newId(),
          kind: 'image',
          uri: a.uri as string,
          name: a.fileName ?? 'photo.jpg',
        }));
      addAttachments(photos);
    } catch {
      Alert.alert('Camera unavailable', 'Could not open the camera.');
    }
  };

  const onUploadFiles = async () => {
    try {
      const picked = await pick({ allowMultiSelection: true, type: [types.allFiles] });
      addAttachments(
        picked.map<Attachment>(f => {
          const name = f.name ?? 'file';
          const isImage = !!f.type && f.type.startsWith('image/');
          return isImage
            ? { id: newId(), kind: 'image', uri: f.uri, name }
            : { id: newId(), kind: 'file', uri: f.uri, name, mime: f.type ?? undefined, size: f.size ?? undefined };
        }),
      );
    } catch (e) {
      if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
        return;
      }
      Alert.alert('Upload failed', 'Could not select the file. Please try again.');
    }
  };

  const titleError = submitted && !title.trim();
  const descError = submitted && !description.trim();

  const onCreate = async () => {
    setSubmitted(true);
    if (!title.trim() || !description.trim() || saving) {
      return;
    }
    setSaving(true);
    try {
      const payload = {
        kind,
        lessonId,
        title: title.trim(),
        description: description.trim(),
        link: link.trim(),
        files: attachments.map(a => ({
          uri: a.uri,
          name: a.name,
          type: a.kind === 'file' && a.mime ? a.mime : mimeFromName(a.name),
        })),
      };
      if (edit) {
        for (const fileId of removedIds) {
          await removeHomeworkAttachment({ kind, lessonId, fileId });
        }
        setRemovedIds([]);
        await updateHomeworkContent(payload);
      } else {
        await addHomeworkContent(payload);
      }
      toast({ type: 'success', title: `${kind} ${edit ? 'updated' : 'created'}`, message: title.trim() });
      navigation.goBack();
    } catch (e: any) {
      toast({
        type: 'error',
        title: `Could not ${edit ? 'update' : 'create'} ${kind.toLowerCase()}`,
        message: e?.message,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenBackground style={{ paddingTop: insets.top }}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => navigation.goBack()}>
          <ArrowLeftIcon size={26} />
        </Pressable>
        <View style={{ marginLeft: 18 }}>
          <Text style={styles.headerTitle}>{edit ? 'Edit' : 'Create'} {kind}</Text>
          <Text style={styles.headerSub}>{subjectName}</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Title + description */}
          <View style={styles.card}>
            <Text style={styles.label}>
              Title <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, titleError && styles.inputError]}
              value={title}
              onChangeText={setTitle}
              placeholder={`Enter ${kind.toLowerCase()} title`}
              placeholderTextColor={t.placeholder}
            />
            {titleError && <Text style={styles.error}>Title is required</Text>}

            <Text style={[styles.label, { marginTop: 16 }]}>
              Description <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, styles.textArea, descError && styles.inputError]}
              value={description}
              onChangeText={setDescription}
              placeholder={`Write ${kind.toLowerCase()} instructions...`}
              placeholderTextColor={t.placeholder}
              multiline
              textAlignVertical="top"
            />
            {descError && <Text style={styles.error}>Description is required</Text>}
          </View>

          {/* Attachments */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Attachments</Text>
            <Text style={styles.cardSub}>Add photos or other files</Text>

            <View style={styles.actionRow}>
              <Pressable
                style={[styles.actionBtn, { backgroundColor: t.bg('#DDF5EF') }]}
                onPress={onTakePhoto}>
                <Ionicons name="camera-outline" size={26} color={t.fg(TEAL)} />
                <Text style={[styles.actionText, { color: t.fg(TEAL) }]}>Take Photo</Text>
              </Pressable>
              <Pressable
                style={[styles.actionBtn, { backgroundColor: t.bg('#E1ECFB') }]}
                onPress={onUploadFiles}>
                <Ionicons name="cloud-upload-outline" size={26} color={t.accent} />
                <Text style={[styles.actionText, { color: t.accent }]}>Upload Files</Text>
              </Pressable>
            </View>

            {existingImages.length > 0 && (
              <View style={styles.thumbGrid}>
                {existingImages.map(img => (
                  <View key={img.id} style={{ width: thumbWidth }}>
                    <Image
                      source={{ uri: img.url }}
                      style={{ width: thumbWidth, height: thumbWidth * 0.8, borderRadius: 12 }}
                      resizeMode="cover"
                    />
                    <Pressable
                      style={styles.removeThumb}
                      hitSlop={8}
                      onPress={() => removeExisting(img.id)}>
                      <Ionicons name="close" size={18} color={t.title} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {existingDocs.map(f => (
              <View key={f.id} style={styles.fileRow}>
                <Image
                  source={
                    f.kind === 'pdf'
                      ? require('../assets/images/tile_pdf.png')
                      : require('../assets/images/tile_docx.png')
                  }
                  style={styles.fileTile}
                  resizeMode="contain"
                />
                <View style={styles.fileDivider} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fileName} numberOfLines={1}>
                    {f.name}
                  </Text>
                  {!!f.size && <Text style={styles.fileSize}>{f.size}</Text>}
                </View>
                <Pressable hitSlop={10} onPress={() => removeExisting(f.id)}>
                  <Ionicons name="close" size={22} color={t.text} />
                </Pressable>
              </View>
            ))}

            {images.length > 0 && (
              <View style={styles.thumbGrid}>
                {images.map(img => (
                  <View key={img.id} style={{ width: thumbWidth }}>
                    <Image
                      source={{ uri: img.uri }}
                      style={{ width: thumbWidth, height: thumbWidth * 0.8, borderRadius: 12 }}
                      resizeMode="cover"
                    />
                    <Pressable
                      style={styles.removeThumb}
                      hitSlop={8}
                      onPress={() => remove(img.id)}>
                      <Ionicons name="close" size={18} color={t.title} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {files.map(f => (
              <View key={f.id} style={styles.fileRow}>
                <Image
                  source={
                    f.mime === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
                      ? require('../assets/images/tile_pdf.png')
                      : require('../assets/images/tile_docx.png')
                  }
                  style={styles.fileTile}
                  resizeMode="contain"
                />
                <View style={styles.fileDivider} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fileName} numberOfLines={1}>
                    {f.name}
                  </Text>
                  {!!f.size && <Text style={styles.fileSize}>{formatSize(f.size)}</Text>}
                </View>
                <Pressable hitSlop={10} onPress={() => remove(f.id)}>
                  <Ionicons name="close" size={22} color={t.text} />
                </Pressable>
              </View>
            ))}

            <Text style={styles.cardSub}>Images, PDF and documents</Text>
          </View>

          {/* Link */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Assignment Link <Text style={styles.optional}>(Optional)</Text>
            </Text>
            <View style={styles.linkInput}>
              <Ionicons name="link-outline" size={24} color={t.fg(TEAL)} />
              <View style={styles.linkDivider} />
              <TextInput
                style={styles.linkText}
                value={link}
                onChangeText={setLink}
                placeholder="https://"
                placeholderTextColor={t.placeholder}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
            </View>
            <Text style={styles.cardSub}>Paste a link to the assignment</Text>
          </View>
        </ScrollView>

        <View style={styles.createWrap}>
          <Pressable
            style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.9 }]}
            onPress={onCreate}>
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.createText}>{edit ? 'Update' : 'Create'} {kind}</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const createStyles = (t: Theme) =>
  StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: t.title },
  headerSub: { fontSize: 12, color: t.text, marginTop: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 16, gap: 14 },
  card: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: t.bg('rgba(255,255,255,0.97)'),
    elevation: 3,
    shadowColor: '#2F6BD6',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  label: { fontSize: 13, fontWeight: '700', color: t.title, marginBottom: 8 },
  required: { color: t.accent },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: t.bg(INPUT_BORDER),
    backgroundColor: t.bg('#F6F9FE'),
    fontSize: 13,
    color: t.title,
  },
  textArea: { minHeight: 110, paddingTop: 12 },
  inputError: { borderColor: t.bg('#E5484D') },
  error: { marginTop: 4, fontSize: 11, color: t.fg('#E5484D') },
  cardTitle: { fontSize: 15, fontWeight: '700', color: t.title },
  optional: { fontSize: 12, fontWeight: '400', color: t.text },
  cardSub: { marginTop: 4, fontSize: 12, color: t.text },
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 14 },
  actionBtn: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  actionText: { fontSize: 13, fontWeight: '700' },
  thumbGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14 },
  removeThumb: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  fileRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: t.bg('#FFEFE6'),
  },
  fileTile: { width: 42, height: 36 },
  fileDivider: { width: 1, height: 30, marginHorizontal: 12, backgroundColor: t.bg('#E4C9B8') },
  fileName: { fontSize: 13, fontWeight: '700', color: t.title },
  fileSize: { fontSize: 11, color: t.text, marginTop: 1 },
  linkInput: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: t.bg(INPUT_BORDER),
    backgroundColor: t.bg('#F6F9FE'),
  },
  linkDivider: { width: 1, height: 26, marginHorizontal: 12, backgroundColor: t.bg(INPUT_BORDER) },
  linkText: { flex: 1, fontSize: 13, color: t.title, paddingVertical: 0 },
  createWrap: { paddingHorizontal: 16, paddingVertical: 12 },
  createBtn: {
    height: 54,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BLUE,
    elevation: 4,
    shadowColor: BLUE,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  createText: { color: colors.white, fontSize: 14, fontWeight: '700' },
});
