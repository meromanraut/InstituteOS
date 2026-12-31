import { User } from '../entity/user.entity.js';

export const removePassword = (user: User) => {
  const { password, sessionVersion, ...userDetails } = user;
  return userDetails;
};
