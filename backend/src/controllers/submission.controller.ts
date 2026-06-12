import { Response } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middlewares/auth.middleware';
import { io } from '../index';
import { sendGradeEmail } from '../services/email.service';

export const submitAssignment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id'] as string;
    const { attachments } = req.body;
    const studentId = req.user!.id;

    const assignment = await prisma.assignment.findUnique({ where: { id } });
    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    const submission = await prisma.submission.upsert({
      where: { assignmentId_studentId: { assignmentId: id, studentId } },
      create: {
        assignmentId: id,
        studentId,
        status: 'SUBMITTED',
        submittedAt: new Date(),
        attachments: attachments?.length ? { create: attachments } : undefined,
      },
      update: {
        status: 'SUBMITTED',
        submittedAt: new Date(),
        ...(attachments?.length && {
          attachments: { deleteMany: {}, create: attachments },
        }),
      },
      include: {
        attachments: true,
        student: { select: { id: true, name: true, avatar: true } },
      },
    });

    res.status(201).json({ submission });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const gradeSubmission = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id'] as string;
    const { grade, feedback } = req.body;

    const submission = await prisma.submission.findUnique({
      where: { id },
      include: {
        assignment: {
          include: { class: true },
        },
        student: { select: { email: true } },
      },
    });

    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    if (submission.assignment.class.teacherId !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const updated = await prisma.submission.update({
      where: { id },
      data: { grade, feedback, status: 'GRADED', gradedAt: new Date() },
    });

    // Create notification for student
    await prisma.notification.create({
      data: {
        userId: submission.studentId,
        title: 'Tarea calificada',
        message: `Tu entrega de "${submission.assignment.title}" ha sido calificada: ${grade}/${submission.assignment.points} pts`,
        type: 'submission_graded',
        link: `/assignments/${submission.assignmentId}`,
      },
    });

    io.to(`user:${submission.studentId}`).emit('submission_graded', { submission: updated });

    // Enviar email al estudiante
    const url = `${process.env.FRONTEND_URL}/classes/${submission.assignment.class.id}/assignments/${submission.assignmentId}`;
    sendGradeEmail(
      submission.student.email,
      submission.assignment.title,
      submission.assignment.class.name,
      grade,
      submission.assignment.points || 100,
      url
    ).catch(console.error);

    res.json({ submission: updated });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const returnSubmission = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id'] as string;
    const submission = await prisma.submission.findUnique({
      where: { id },
      include: {
        assignment: { include: { class: true } },
      },
    });

    if (!submission || submission.assignment.class.teacherId !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const updated = await prisma.submission.update({
      where: { id },
      data: { status: 'RETURNED' },
    });

    res.json({ submission: updated });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getClassGrades = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const classId = req.params['classId'] as string;
    const cls = await prisma.class.findUnique({ where: { id: classId } });

    if (!cls || cls.teacherId !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const assignments = await prisma.assignment.findMany({
      where: { classId },
      include: {
        submissions: {
          include: {
            student: { select: { id: true, name: true, email: true, avatar: true } },
          },
        },
      },
    });

    const enrollments = await prisma.enrollment.findMany({
      where: { classId },
      include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
    });

    res.json({ assignments, students: enrollments.map((e) => e.user) });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};
