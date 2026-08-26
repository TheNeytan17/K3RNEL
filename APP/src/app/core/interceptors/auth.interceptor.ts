import { inject } from '@angular/core';

import {
    HttpInterceptorFn,
} from '@angular/common/http';

import { AuthService } from '../services/auth.service';

import { environment } from '../../../environments/environment.development';

export const authInterceptor: HttpInterceptorFn =
    (request, next) => {
        const authService =
            inject(AuthService);

        const token =
            authService.obtenerToken();

        // Only attach the token to our own API. External services
        // (e.g. the locations API) reject unknown CORS headers,
        // which makes browsers block the request entirely.
        if (!token || !request.url.startsWith(environment.apiUrl)) {
            return next(request);
        }

        const requestAutenticado =
            request.clone({
                setHeaders: {
                    Authorization:
                        `Bearer ${token}`,
                },
            });

        return next(requestAutenticado);
    };