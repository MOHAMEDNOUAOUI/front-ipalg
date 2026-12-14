export interface PageableResponse<T> {
  content: T[];
  pageable: {
    sort: {
      empty: boolean;
      sorted: boolean;
      unsorted: boolean;
    };
    offset: number;
    pageNumber: number;
    pageSize: number;
    paged: boolean;
    unpaged: boolean;
  };
  last: boolean;
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
  sort: {
    empty: boolean;
    sorted: boolean;
    unsorted: boolean;
  };
  first: boolean;
  numberOfElements: number;
  empty: boolean;
}
export interface BackEndResponse<T> {
  success: boolean;
  data: PageableResponse<T>;
  message: string;
}

/** Reponse du backend pour un seul objet (creation, modification, detail). */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string | null;
}

/** Corps d'erreur commun a tous les services backend. */
export interface ApiError {
  status: number;
  code: string;
  message: string;
  details?: { field: string; message: string }[];
}

/** Message lisible tire d'une erreur HTTP du backend. */
export function errorMessage(e: any, fallback = 'Une erreur est survenue'): string {
  const body = e?.error as Partial<ApiError> | undefined;
  if (body?.details?.length) {
    return body.details.map((d) => `${d.field} : ${d.message}`).join(' ; ');
  }
  return body?.message || fallback;
}
