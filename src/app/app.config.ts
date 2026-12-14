import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideIcons } from '@ng-icons/core';
import {
  tablerArrowsExchange,
  tablerCheck,
  tablerChevronLeft,
  tablerChevronRight,
  tablerChevronUp,
  tablerDownload,
  tablerInbox,
  tablerMail,
  tablerPencil,
  tablerPlus,
  tablerTrash,
  tablerArrowUpRight,
  tablerArrowDownRight,
  tablerX,
  tablerBell,
  tablerBuildingEstate,
  tablerBuildingSkyscraper,
  tablerCalculator,
  tablerCalendarDue,
  tablerChevronDown,
  tablerClipboardList,
  tablerCoin,
  tablerFileCertificate,
  tablerFileStack,
  tablerFolder,
  tablerGavel,
  tablerHelpCircle,
  tablerHistory,
  tablerHome2,
  tablerKey,
  tablerLayoutDashboard,
  tablerLayoutSidebarLeftCollapse,
  tablerLayoutSidebarLeftExpand,
  tablerLogout,
  tablerListDetails,
  tablerMapPin,
  tablerSearch,
  tablerSettings,
  tablerShieldLock,
  tablerSitemap,
  tablerTools,
  tablerTruckDelivery,
  tablerUsers,
} from '@ng-icons/tabler-icons';

import { routes } from './app.routes';
import { Iplaginterceptor } from './config/ipalg.interceptor';
import { KeycloakService } from './auth/keycloak.service';
import { PermissionsStore } from './auth/permissions.store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Login Keycloak avant d'afficher l'application (desactive si KEYCLOAK_URL est vide).
    provideAppInitializer(async () => {
      const keycloak = inject(KeycloakService);
      const permissions = inject(PermissionsStore);
      await keycloak.init();
      // Les droits viennent du backend (profil de l'utilisateur) : a charger avant d'afficher menus et boutons.
      await permissions.load();
    }),
    provideZoneChangeDetection({ eventCoalescing: true }),
    // Lazy routes load on navigation; preloading every module up front competed with the first paint.
    provideRouter(routes),
    provideHttpClient(withInterceptors([Iplaginterceptor])),
    // Icons referenced by name in config/navigation.ts must be registered here.
    provideIcons({
      tablerArrowsExchange,
      tablerCheck,
      tablerChevronLeft,
      tablerChevronRight,
      tablerChevronUp,
      tablerDownload,
      tablerInbox,
      tablerMail,
      tablerPencil,
      tablerPlus,
      tablerTrash,
      tablerArrowUpRight,
      tablerArrowDownRight,
      tablerX,
      tablerBell,
      tablerBuildingEstate,
      tablerBuildingSkyscraper,
      tablerCalculator,
      tablerCalendarDue,
      tablerChevronDown,
      tablerClipboardList,
      tablerCoin,
      tablerFileCertificate,
      tablerFileStack,
      tablerFolder,
      tablerGavel,
      tablerHelpCircle,
      tablerHistory,
      tablerHome2,
      tablerKey,
      tablerLayoutDashboard,
      tablerLayoutSidebarLeftCollapse,
      tablerLayoutSidebarLeftExpand,
      tablerLogout,
      tablerListDetails,
      tablerMapPin,
      tablerSearch,
      tablerSettings,
      tablerShieldLock,
      tablerSitemap,
      tablerTools,
      tablerTruckDelivery,
      tablerUsers,
    }),
  ],
};
