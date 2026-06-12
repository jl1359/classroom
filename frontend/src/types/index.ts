export type Role = 'TEACHER' | 'STUDENT';
export type SubmissionStatus = 'PENDING' | 'SUBMITTED' | 'GRADED' | 'RETURNED';
export type AssignmentType = 'ASSIGNMENT' | 'QUIZ' | 'QUESTION' | 'MATERIAL';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatar?: string;
  createdAt?: string;
}

export interface Class {
  id: string;
  name: string;
  section?: string;
  subject?: string;
  description?: string;
  code: string;
  coverColor: string;
  archived: boolean;
  teacherId: string;
  teacher: Pick<User, 'id' | 'name' | 'avatar'>;
  enrollments?: Enrollment[];
  _count?: { enrollments: number; assignments: number; posts: number };
  createdAt: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  classId: string;
  user: User;
  createdAt: string;
}

export interface Post {
  id: string;
  content: string;
  classId: string;
  authorId: string;
  author: Pick<User, 'id' | 'name' | 'avatar' | 'role'>;
  attachments: Attachment[];
  comments: Comment[];
  _count: { comments: number };
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  content: string;
  postId?: string;
  authorId: string;
  author: Pick<User, 'id' | 'name' | 'avatar'>;
  createdAt: string;
}

export interface Assignment {
  id: string;
  title: string;
  instructions?: string;
  type: AssignmentType;
  dueDate?: string;
  points?: number;
  classId: string;
  createdById: string;
  createdBy: Pick<User, 'id' | 'name' | 'avatar'>;
  attachments: Attachment[];
  submissions?: Submission[];
  _count: { submissions: number };
  createdAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  status: SubmissionStatus;
  grade?: number;
  feedback?: string;
  submittedAt?: string;
  gradedAt?: string;
  student?: User;
  attachments: Attachment[];
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: string;
  size?: number;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  link?: string;
  type: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  totalPages: number;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}
