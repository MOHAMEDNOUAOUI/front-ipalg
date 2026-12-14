import { computed, effect, inject, Injectable } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';
import { Profil } from '../Models/Environnement/Profil';
import { ProfileService } from '../services/Profiles/profile-service';
import { BaseFilter, BaseStore, GenericState } from './type.generic';

type Filter = BaseFilter;

const initialState: GenericState<Profil & { etat?: string }, Filter> = {
  data: [],
  totalPages: 0,
  totalElements: 0,
  message: '',
  isLoading: false,
  filter: { page: 0, size: 10, search: '', label: '' },
  numberOfElements: 0,
  selectedData: null,
  selectedRows: [],
  columns: [
    { label: 'Profil', value: 'libelle', bold: true, active: true },
    { label: 'Code', value: 'code', active: true },
    { label: 'Description', value: 'description', active: true },
    { label: 'Permissions', value: 'permissionsCount', active: true },
    { label: 'État', value: 'etat', active: true },
  ],
};

type Row = Profil & { etat?: string };

@Injectable({ providedIn: 'root' })
export class ProfileStore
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
    withMethods((store, profileService = inject(ProfileService)) => ({
      setSelectedData: (data: Row | null) => patchState(store, { selectedData: data }),

      updateFilter: (filter: Partial<Filter>) =>
        patchState(store, { filter: { ...store.filter(), ...filter } }),

      updateSearch: (search: string) =>
        patchState(store, { filter: { ...store.filter(), search, page: 0 } }),

      updateSelectedRow: (data: Row) => {
        const selected = store.selectedRows();
        const exists = selected.some((row: Row) => row.id === data.id);
        patchState(store, {
          selectedRows: exists ? selected.filter((row) => row.id !== data.id) : [...selected, data],
        });
      },

      setAllRowsSelected: (selected: boolean) =>
        patchState(store, { selectedRows: selected ? [...store.data()] : [] }),

      loadData: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { isLoading: true })),
          switchMap(() =>
            profileService.list(store.filter()).pipe(
              tap((response) =>
                patchState(store, {
                  data: response.data.content.map((p) => ({ ...p, etat: p.actif ? 'Actif' : 'Désactivé' })),
                  totalElements: response.data.totalElements,
                  totalPages: response.data.totalPages,
                  message: response.message ?? '',
                  numberOfElements: response.data.numberOfElements,
                  isLoading: false,
                })
              ),
              catchError((error) => {
                console.error('Error loading profils', error);
                patchState(store, { isLoading: false });
                return EMPTY;
              })
            )
          )
        )
      ),
    }))
  )
  implements BaseStore<Row, Filter>
{
  constructor() {
    super();
    // Recharge a chaque changement de filtre (page, taille, recherche).
    effect(
      () => {
        this.filter();
        this.loadData();
      },
      { allowSignalWrites: true }
    );
  }
}
