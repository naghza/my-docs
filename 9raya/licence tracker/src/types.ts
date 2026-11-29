export type Status = 'Non déposée' | 'Dossier déposé' | 'Acceptée' | 'Refusée';

export interface Application {
    id: string;
    university: string;
    faculty: string;
    city: string;
    licence: string;
    academicYear: string;
    openingDate: string;
    deadline: string;
    officialLink: string;
    status: Status;
    notes: string;
}

export interface JobApplication {
    id: string;
    company: string;
    role: string;
    speciality?: string;
    city: string;
    postCount?: string;
    applyDate: string;
    examDate?: string;
    link: string;
    status: Status;
    notes: string;
}
