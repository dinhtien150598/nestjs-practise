import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom, type TimeoutError } from 'rxjs';
import { catchError, timeout as rxTimeout } from 'rxjs/operators';
import { AxiosError } from 'axios';

interface GithubRepo {
  full_name: string;
  description: string | null;
  stargazers_count: number;
}

/**
 * Typed outbound HTTP client built on `HttpService` (@nestjs/axios). The
 * axios instance comes from `HttpModule.register({ timeout })` in the module
 * — instances are injectable for per-client interceptors (retry, auth).
 */
@Injectable()
export class GithubClient {
  constructor(private readonly http: HttpService) {}

  async getRepo(fullName: string): Promise<GithubRepo> {
    const { data } = await firstValueFrom(
      this.http
        .get<GithubRepo>(`https://api.github.com/repos/${fullName}`)
        .pipe(
          rxTimeout(5_000),
          catchError((error: unknown) => {
            throw this.toUnavailable(error, fullName);
          }),
        ),
    );
    return data;
  }

  private toUnavailable(error: unknown, target: string): Error {
    const reason =
      error instanceof AxiosError && error.code === 'ECONNABORTED'
        ? 'timeout'
        : (error as TimeoutError)?.name === 'TimeoutError'
          ? 'timeout'
          : 'unreachable';
    return new ServiceUnavailableException(`GitHub ${target} ${reason}`, {
      errorCode: 'UPSTREAM_UNAVAILABLE',
    } as never);
  }
}
