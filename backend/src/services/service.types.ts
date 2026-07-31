/**
 * The base contract every service extends.
 *
 * `init()` is optional: when a service declares one, the container awaits it during
 * `initServices()` in registration order, so anything a service needs to fetch or warm up at
 * boot happens before the server accepts a request.
 */
export interface IService {
    init?(): Promise<void>;
}
