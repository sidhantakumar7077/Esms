import { apiPost } from './client';

export type UploadFile = { uri: string; name: string; type: string };

/**
 * Adds homework (creation_type 0) or classwork (creation_type 1) content to a lesson.
 * Note: this endpoint answers `{ status: "success" | ..., msg }` instead of the usual envelope.
 */
/**
 * Removes one existing attachment from homework/classwork.
 * NOTE: endpoint name and params are inferred from the Postman collection entry
 * "Remove Homework And Classwork Content" — verify against the real request.
 */
export async function removeHomeworkAttachment(p: {
  kind: 'Homework' | 'Classwork';
  lessonId: string;
  fileId: string;
}): Promise<void> {
  const res = await apiPost<{ status: unknown; msg?: string }>('remove-homework-and-classwork-content', {
    creation_type: p.kind === 'Homework' ? 0 : 1,
    lession_id: p.lessonId, // (sic)
    file_id: p.fileId,
  });
  if (res.status !== 'success' && res.status !== true) {
    throw new Error(res.msg || 'Could not remove the file.');
  }
}

export async function updateHomeworkContent(p: {
  kind: 'Homework' | 'Classwork';
  lessonId: string;
  title: string;
  description: string;
  link?: string;
  files: UploadFile[];
}): Promise<void> {
  const res = await apiPost<{ status: unknown; msg?: string }>('update-homework-and-classwork-content', {
    creation_type: p.kind === 'Homework' ? 0 : 1,
    lession_id: p.lessonId, // (sic)
    title: p.title,
    description: p.description,
    assignment_url: p.link || undefined,
    ...(p.files.length > 0 ? { 'file[]': p.files } : {}),
  });
  if (res.status !== 'success' && res.status !== true) {
    throw new Error(res.msg || 'Could not update.');
  }
}

export async function addHomeworkContent(p: {
  kind: 'Homework' | 'Classwork';
  lessonId: string;
  title: string;
  description: string;
  link?: string;
  files: UploadFile[];
}): Promise<void> {
  const res = await apiPost<{ status: unknown; msg?: string }>('add-homework-and-classwork-content', {
    creation_type: p.kind === 'Homework' ? 0 : 1,
    lession_id: p.lessonId,
    title: p.title,
    description: p.description,
    attatchment_url: p.link || undefined, // (sic) spelled this way by the API
    ...(p.files.length > 0 ? { 'file[]': p.files } : {}),
  });
  if (res.status !== 'success' && res.status !== true) {
    throw new Error(res.msg || 'Could not save.');
  }
}
