import { PaymentsService } from './payments.service.js';
import { vi } from 'vitest';
it('scopes a balance to the selected course', async () => {
  const q = {
    select: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    getRawOne: async () => ({ total: '10.10' }),
  };
  const service = new PaymentsService(
    { createQueryBuilder: () => q } as never,
    {
      manager: { existsBy: async () => true },
      findOne: async () => ({ fee: '23.30' }),
    } as never,
  );
  const result = await service.getOutstandingAmount('student', 'course');
  expect(q.andWhere).toHaveBeenCalledWith('payment.course_id = :courseId', {
    courseId: 'course',
  });
  expect(result.outstanding_amount).toBe(13.2);
});
