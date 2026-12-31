import { AttendanceService } from './attendance.service.js';
import { ForbiddenException } from '@nestjs/common';
it('rejects corrections by an unassigned teacher', async () => {
  const repo = {
    findOne: async () => ({
      enrollment: { course: { teacher: { id: 'owner' } } },
    }),
  };
  const service = Object.assign(Object.create(AttendanceService.prototype), {
    attendanceRepo: repo,
  });
  await expect(
    service.update('id', { status: 'LATE' }, { role: 'teacher', id: 'other' }),
  ).rejects.toBeInstanceOf(ForbiddenException);
});
