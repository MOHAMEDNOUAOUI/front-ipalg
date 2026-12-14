import { computed, effect, inject, Injectable } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';
import { BackEndResponse } from '../interfaces/PageableResponse';
import { Bien, ETAT_LABELS, STATUT_LABELS } from '../Models/Patrimoine/Bien';
import { BiensService } from '../services/BiensService';
import { CategoriesService } from '../services/CategoriesService';
import { BaseFilter, BaseStore, GenericState } from './type.generic';

export type BienFilter = BaseFilter & { statut: string; ville: string };

const initialState: GenericState<Bien, BienFilter> = {
  data: [],
  totalPages: 0,
  totalElements: 0,
  message: '',
  isLoading: false,
  filter: { page: 0, size: 10, search: '', label: '', statut: '', ville: '' },
  numberOfElements: 0,
  selectedData: null,
  selectedRows: [],
  columns: [
    {
      label: 'Bien',
      active: true,
      value: [
        { value: 'designation', bold: true, type: 'string' },
        { value: 'code', type: 'string' },
      ],
    },
    { label: 'Catégories', value: 'categoriesLabel', type: 'string', active: true },
    { label: 'Ville', value: 'ville', type: 'string', active: true },
    { label: 'État', value: 'etatLabel', type: 'string', active: true },
    { label: 'Statut', value: 'statutLabel', type: 'string', active: true },
    { label: 'Valeur comptable', value: 'valeurComptable', type: 'string', active: false },
    { label: 'Modifié le', value: 'updatedAt', type: 'DATE', active: true },
  ],
};

/**
 * Ajoute a chaque ligne les libelles que la table affiche telle quelle. Le backend renvoie les categories par
 * code de niveau : on les remet dans l'ordre d'affichage des niveaux (`order`, vide tant qu'il n'est pas charge).
 */
function decorate(b: Bien, order: Map<string, number>): Bien {
  const rank = (niveauId: string) => order.get(niveauId) ?? Number.MAX_SAFE_INTEGER;
  return {
    ...b,
    statutLabel: STATUT_LABELS[b.statut] ?? b.statut,
    etatLabel: b.etat ? (ETAT_LABELS[b.etat] ?? b.etat) : '',
    categoriesLabel: [...(b.categories ?? [])]
      .sort((x, y) => rank(x.niveauId) - rank(y.niveauId))
      .map((c) => c.valeurLibelle)
      .join(' › '),
  };
}

@Injectable({ providedIn: 'root' })
export class BiensStore
  extends signalStore(
    withState(initialState),
    withComputed((store) => ({
      data: computed(() => store.data()),
      selectedRowsData: computed(() => store.selectedRows()),
      totalElements: computed(() => store.totalElements()),
      totalPages: computed(() => store.totalPages()),
      isLoading: computed(() => store.isLoading()),
      filter: computed(() => store.filter()),
      selectedData: computed(() => store.selectedData()),
      columns: computed(() => store.columns()),
      message: computed(() => store.message()),
      numberOfElements: computed(() => store.numberOfElements()),
    })),
    withMethods((store, service = inject(BiensService), categories = inject(CategoriesService)) => {
      const order = new Map<string, number>();
      return {
        /** Charge une fois l'ordre d'affichage des niveaux (si la lecture est refusee, l'ordre alphabetique reste). */
        loadNiveauOrder: () =>
          categories.niveaux().subscribe({
            next: (r) => {
              r.data.forEach((n) => order.set(n.id, n.ordreAffichage));
              patchState(store, { data: store.data().map((b) => decorate(b, order)) });
            },
            error: () => undefined,
          }),
        // Un changement de filtre (hors pagination) revient a la premiere page.
        updateFilter: (filter: Partial<BienFilter>) => {
          const paging = 'page' in filter || 'size' in filter;
          patchState(store, {
            filter: { ...store.filter(), ...(paging ? {} : { page: 0 }), ...filter },
          });
        },
        setSelectedData: (data: Bien | null) => patchState(store, { selectedData: data }),
        updateSearch: (search: string) =>
          patchState(store, { filter: { ...store.filter(), page: 0, search } }),
        updateSelectedRow: (data: Bien) => {
          const rows = store.selectedRows();
          const exists = rows.some((r: Bien) => r.id === data.id);
          patchState(store, {
            selectedRows: exists ? rows.filter((r) => r.id !== data.id) : [...rows, data],
          });
        },
        setAllRowsSelected: (selected: boolean) =>
          patchState(store, { selectedRows: selected ? [...store.data()] : [] }),

        loadData: rxMethod<void>(
          pipe(
            tap(() => patchState(store, { isLoading: true })),
            switchMap(() =>
              service.list(store.filter()).pipe(
                tap((r: BackEndResponse<Bien>) =>
                  patchState(store, {
                    data: r.data.content.map((b) => decorate(b, order)),
                    totalElements: r.data.totalElements,
                    totalPages: r.data.totalPages,
                    numberOfElements: r.data.numberOfElements,
                    message: r.message,
                    isLoading: false,
                  }),
                ),
                catchError((error) => {
                  console.error('Chargement des biens impossible', error);
                  patchState(store, { isLoading: false });
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),
      };
    }),
  )
  implements BaseStore<Bien, BienFilter>
{
  constructor() {
    super();
    this.loadNiveauOrder();
    effect(() => {
      this.filter();
      this.loadData();
    });
  }
}
