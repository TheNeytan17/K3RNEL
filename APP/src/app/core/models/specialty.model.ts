export interface Specialty {
    id : number;
    name : string;
    description? : string | null;
    state : boolean;
}

export interface SpecialtyCreateDto {
    id : number;
    name : string;
    description? : string | null;
    state : boolean;
}

export interface SpecialtyUpdateDto {
    id : number;
    name : string;
    description? : string | null;
    state : boolean;
}