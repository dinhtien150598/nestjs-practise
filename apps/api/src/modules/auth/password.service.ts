import { Injectable } from '@nestjs/common';
import { hash as argonHash, verify as argonVerify } from 'argon2';

/**
 * Thin argon2 wrapper — keeping the library out of services makes the auth
 * flow testable and the algorithm swappable.
 */
@Injectable()
export class PasswordService {
  hash(plain: string): Promise<string> {
    return argonHash(plain);
  }

  verify(hashValue: string, plain: string): Promise<boolean> {
    return argonVerify(hashValue, plain);
  }
}
