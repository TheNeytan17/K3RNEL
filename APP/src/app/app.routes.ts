import { Routes } from '@angular/router';
import { MainLayout } from './layout/main-layout/main-layout';
import { Home } from './pages/home/home';
import { UserAdminList } from './pages/user/user-admin-list/user-admin-list';
import { UserDetail } from './pages/user/user-detail/user-detail';
import { UserUpdate } from './pages/user/user-update/user-update';
import { CategoryList } from './pages/category/category-list/category-list';
import { CategoryDetail } from './pages/category/category-detail/category-detail';
import { ServiceList } from './pages/service/service-list/service-list';
import { ServiceDetail } from './pages/service/service-detail/service-detail';
import { ServiceCreatePage } from './pages/service/service-create/service-create';
import { ServiceUpdatePage } from './pages/service/service-update/service-update';
import { SpecialtyList } from './pages/specialty/specialty-list/specialty-list';
import { ImplantListAdmin } from './pages/implant/implant-list-admin/implant-list-admin';
import { ProfessionalProfileList } from './pages/professional/professional-list/professional-list';
import { ProfessionalDetail } from './pages/professional/professional-detail/professional-detail';
import { ProfessionalProfileCreatePage } from './pages/professional/professional-create/professional-create';
import { ProfessionalUpdatePage } from './pages/professional/professional-update/professional-update';
import { AppointmentListAdmin } from './pages/appointment/appointment-list-admin/appointment-list-admin';
import { AppointmentDetail } from './pages/appointment/appointment-detail/appointment-detail';
import { AppointmentDetailUser } from './pages/appointment/appointment-detail-user/appointment-detail-user';
import { AppointmentCreatePage } from './pages/appointment/appointment-create/appointment-create';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { SinAutorizacion } from './pages/auth/sin-autorizacion/sin-autorizacion';
import { Login } from './pages/user/login/login';
import { Perfil } from './pages/perfil/perfil';
import { UserSettings } from './pages/settings/user-settings/user-settings';
import { Register } from './pages/user/register/register';
import { AppointmentProfessionalAgenda } from './pages/appointment/appointment-professional-agenda/appointment-professional-agenda';
import { AppointmentAdminAgenda } from './pages/appointment/appointment-admin-agenda/appointment-admin-agenda';
import { ClientHistoryComponent } from './pages/appointment/appointment-client-history/appointment-client-history';
import { Reports } from './pages/report/reports/reports';
import { ReportProfessional } from './pages/report/report-professional/report-professional';
import { CyberwareSystem } from './pages/cyberware/cyberware-system/cyberware-system';

export const routes: Routes = [
    {
        path: '',
        component: MainLayout,
        children: [
            {
                path: '',
                component: Home,
                title: 'pageTitles.home'
            },
            {
                path: 'users',
                component: UserAdminList,
                title: 'pageTitles.userList',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'users/:id',
                component: UserDetail,
                title: 'pageTitles.userDetail',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'users/:id/edit',
                component: UserUpdate,
                title: 'pageTitles.userEdit',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'category',
                component: CategoryList,
                title: 'pageTitles.categoryList',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'category/:id',
                component: CategoryDetail,
                title: 'pageTitles.categoryDetail',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'specialty',
                component: SpecialtyList,
                title: 'pageTitles.specialtyList',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'implant',
                component: ImplantListAdmin,
                title: 'pageTitles.implantList',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'service',
                component: ServiceList,
                title: 'pageTitles.serviceList',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'service/create',
                component: ServiceCreatePage,
                title: 'pageTitles.serviceCreate',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'service/:id',
                component: ServiceDetail,
                title: 'pageTitles.serviceDetail',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'service/:id/edit',
                component: ServiceUpdatePage,
                title: 'pageTitles.serviceUpdate',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'professional',
                component: ProfessionalProfileList,
                title: 'pageTitles.professionalList',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'professional/agenda',
                component: AppointmentProfessionalAgenda,
                title: 'pageTitles.professionalAgenda',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'professional/report',
                component: ReportProfessional,
                title: 'pageTitles.professionalReport',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['PROFESSIONAL'] },
            },
            {
                path: 'professional/create',
                component: ProfessionalProfileCreatePage,
                title: 'pageTitles.professionalCreate',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'professional/:id/edit',
                component: ProfessionalUpdatePage,
                title: 'pageTitles.professionalUpdate',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'professional/:id',
                component: ProfessionalDetail,
                title: 'pageTitles.professionalDetail',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'appointment',
                component: AppointmentListAdmin,
                title: 'pageTitles.appointmentList',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'appointment/create',
                component: AppointmentCreatePage,
                title: 'pageTitles.appointmentCreate',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'USER'] },
            },
            {
                path: 'appointment/history',
                component: ClientHistoryComponent,
                title: 'pageTitles.appointmentHistory',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['USER', 'ADMIN'] },
            },
            {
                path: 'appointment/agenda',
                component: AppointmentAdminAgenda,
                title: 'pageTitles.adminAgenda',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'appointment/my/:id',
                component: AppointmentDetailUser,
                title: 'pageTitles.appointmentDetailUser',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['USER', 'ADMIN'] },
            },
            {
                path: 'appointment/:id',
                component: AppointmentDetail,
                title: 'pageTitles.appointmentDetail',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'login',
                component: Login,
                title: 'pageTitles.login'
            },
            {
                path: 'register',
                component: Register,
                title: 'pageTitles.register',
            },
            {
                path: 'perfil',
                component: Perfil,
                title: 'pageTitles.perfil',
                canActivate: [authGuard],
            },
            {
                path: 'configuracion',
                component: UserSettings,
                title: 'pageTitles.settings',
                canActivate: [authGuard],
            },
            {
                path: 'sin-autorizacion',
                component: SinAutorizacion,
                title: 'pageTitles.unauthorized',
            },
            {
                path: 'reports',
                component: Reports,
                canActivate: [roleGuard],
                data: { roles: ['ADMIN'] },
                title: 'pageTitles.reports',
            },
            {
                path: 'cyberware-system',
                component: CyberwareSystem,
                title: 'pageTitles.cyberwareSystem',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL', 'USER'] },
            }
        ]
    },
    {
        path: '**',
        redirectTo: ''
    }
];
