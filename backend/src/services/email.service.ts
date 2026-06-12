import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY || 're_dummy');

export const sendNewAssignmentEmail = async (studentEmails: string[], assignmentTitle: string, className: string, url: string) => {
  if (!process.env.RESEND_API_KEY) return;
  try {
    await resend.emails.send({
      from: 'Classroom App <onboarding@resend.dev>',
      to: studentEmails,
      subject: `Nueva Tarea en ${className}: ${assignmentTitle}`,
      html: `
        <div style="font-family: sans-serif; max-w: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
          <div style="background-color: #3b82f6; padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Nueva Tarea</h1>
          </div>
          <div style="padding: 24px;">
            <p>Se ha publicado una nueva tarea en tu clase <strong>${className}</strong>:</p>
            <h2 style="color: #111827; margin-bottom: 16px;">${assignmentTitle}</h2>
            <a href="${url}" style="display: inline-block; background-color: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              Ver Tarea
            </a>
          </div>
        </div>
      `,
    });
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

export const sendGradeEmail = async (studentEmail: string, assignmentTitle: string, className: string, grade: number, points: number, url: string) => {
  if (!process.env.RESEND_API_KEY) return;
  try {
    await resend.emails.send({
      from: 'Classroom App <onboarding@resend.dev>',
      to: studentEmail,
      subject: `Tarea Calificada en ${className}: ${assignmentTitle}`,
      html: `
        <div style="font-family: sans-serif; max-w: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
          <div style="background-color: #10b981; padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Tarea Calificada</h1>
          </div>
          <div style="padding: 24px;">
            <p>Tu tarea ha sido calificada en la clase <strong>${className}</strong>:</p>
            <h2 style="color: #111827; margin-bottom: 8px;">${assignmentTitle}</h2>
            <p style="font-size: 18px; margin-bottom: 16px;">Calificación: <strong>${grade} / ${points}</strong></p>
            <a href="${url}" style="display: inline-block; background-color: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              Ver Detalles
            </a>
          </div>
        </div>
      `,
    });
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

export const sendClassInviteEmail = async (email: string, className: string, teacherName: string, joinCode: string, joinUrl: string) => {
  if (!process.env.RESEND_API_KEY) return;
  try {
    await resend.emails.send({
      from: 'Classroom App <onboarding@resend.dev>',
      to: email,
      subject: `Invitación para unirte a ${className}`,
      html: `
        <div style="font-family: sans-serif; max-w: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
          <div style="background-color: #f59e0b; padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">¡Has sido invitado!</h1>
          </div>
          <div style="padding: 24px;">
            <p><strong>${teacherName}</strong> te ha invitado a unirte a la clase <strong>${className}</strong>.</p>
            <p>Puedes unirte ingresando el siguiente código:</p>
            <h2 style="color: #111827; background: #f3f4f6; padding: 12px; text-align: center; border-radius: 6px; letter-spacing: 2px;">${joinCode}</h2>
            <p style="margin-top: 24px;">O haz clic en el botón de abajo:</p>
            <a href="${joinUrl}" style="display: inline-block; background-color: #f59e0b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              Unirse a la Clase
            </a>
          </div>
        </div>
      `,
    });
  } catch (error) {
    console.error('Error sending invite email:', error);
  }
};
