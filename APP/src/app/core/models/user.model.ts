import { ROL } from './rol.model';

export interface User {
    id: number;
    name: string;
    email: string;
    password: string;
    phone: string;
    state: boolean;
    role: ROL;
}

export interface UserCreateDto {
    id: number;
    name: string;
    email: string;
    password: string;
    phone: string;
    state: boolean;
    role: ROL;
}

export interface UserUpdateDto {
    id: number;
    name: string;
    email: string;
    password: string;
    phone: string;
    state: boolean;
    role: ROL;
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface LoginResult {
    token: string;
}

export interface RegisterRequest {
     fullName: string;
     email: string;
     password: string;
     phone: string;
}