import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create teacher
  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@classroom.app' },
    update: {},
    create: {
      name: 'Prof. Ana García',
      email: 'teacher@classroom.app',
      password: await bcrypt.hash('password123', 12),
      role: 'TEACHER',
    },
  });

  // Create students
  const student1 = await prisma.user.upsert({
    where: { email: 'student1@classroom.app' },
    update: {},
    create: {
      name: 'Carlos López',
      email: 'student1@classroom.app',
      password: await bcrypt.hash('password123', 12),
      role: 'STUDENT',
    },
  });

  const student2 = await prisma.user.upsert({
    where: { email: 'student2@classroom.app' },
    update: {},
    create: {
      name: 'María Rodríguez',
      email: 'student2@classroom.app',
      password: await bcrypt.hash('password123', 12),
      role: 'STUDENT',
    },
  });

  // Create a class
  const cls = await prisma.class.upsert({
    where: { code: 'MATH101' },
    update: {},
    create: {
      name: 'Matemáticas Avanzadas',
      section: 'Sección A',
      subject: 'Matemáticas',
      description: 'Álgebra, cálculo y estadística para bachillerato',
      code: 'MATH101',
      coverColor: '#1a73e8',
      teacherId: teacher.id,
    },
  });

  // Enroll students
  await prisma.enrollment.upsert({
    where: { userId_classId: { userId: student1.id, classId: cls.id } },
    update: {},
    create: { userId: student1.id, classId: cls.id },
  });

  await prisma.enrollment.upsert({
    where: { userId_classId: { userId: student2.id, classId: cls.id } },
    update: {},
    create: { userId: student2.id, classId: cls.id },
  });

  // Create a post
  await prisma.post.create({
    data: {
      content: '¡Bienvenidos al curso de Matemáticas Avanzadas! Esta semana comenzaremos con álgebra lineal. Revisen el material de la sección 1.',
      classId: cls.id,
      authorId: teacher.id,
    },
  });

  // Create an assignment
  await prisma.assignment.create({
    data: {
      title: 'Tarea 1: Matrices y Determinantes',
      instructions: 'Resolver los ejercicios 1-20 del capítulo 3. Mostrar todo el procedimiento.',
      type: 'ASSIGNMENT',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      points: 100,
      classId: cls.id,
      createdById: teacher.id,
    },
  });

  console.log('✅ Seed completed!');
  console.log('👩‍🏫 Teacher: teacher@classroom.app / password123');
  console.log('👨‍🎓 Student 1: student1@classroom.app / password123');
  console.log('👩‍🎓 Student 2: student2@classroom.app / password123');
  console.log(`🏫 Class code: MATH101`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
