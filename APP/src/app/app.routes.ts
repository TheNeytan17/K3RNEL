import { Routes } from '@angular/router';
import { MainLayout } from './layout/main-layout/main-layout';
import { Home } from './pages/home/home';
import { UserAdminList } from './pages/user/user-admin-list/user-admin-list';
import { UserDetail } from './pages/user/user-detail/user-detail';
import { CategoryList } from './pages/category/category-list/category-list';
import { CategoryDetail } from './pages/category/category-detail/category-detail';
import { ServiceList } from './pages/service/service-list/service-list';
import { ServiceDetail } from './pages/service/service-detail/service-detail';
import { ServiceCreatePage } from './pages/service/service-create/service-create';
import { ServiceUpdatePage } from './pages/service/service-update/service-update';
import { SpecialtyList } from './pages/specialty/specialty-list/specialty-list';
import { ProfessionalProfileList } from './pages/professional/professional-list/professional-list';
import { ProfessionalDetail } from './pages/professional/professional-detail/professional-detail';
import { ProfessionalProfileCreatePage } from './pages/professional/professional-create/professional-create';
import { ProfessionalUpdatePage } from './pages/professional/professional-update/professional-update';
import { AppointmentListAdmin } from './pages/appointment/appointment-list-admin/appointment-list-admin';
import { AppointmentDetail } from './pages/appointment/appointment-detail/appointment-detail';
import { AppointmentCreatePage } from './pages/appointment/appointment-create/appointment-create';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { SinAutorizacion } from './pages/auth/sin-autorizacion/sin-autorizacion';
import { Login } from './pages/user/login/login';
import { Perfil } from './pages/perfil/perfil';
import { Register } from './pages/user/register/register';
import { AppointmentProfessionalAgenda } from './pages/appointment/appointment-professional-agenda/appointment-professional-agenda';
import { AppointmentAdminAgenda } from './pages/appointment/appointment-admin-agenda/appointment-admin-agenda';
import { ClientHistoryComponent } from './pages/appointment/appointment-client-history/appointment-client-history';
import { Reports } from './pages/report/reports/reports';

export const routes: Routes = [
    {
        path: '',
        component: MainLayout,
        children: [
            {
                path: '',
                component: Home,
                title: 'K3RNEL'
            },
            {
                path: 'users',
                component: UserAdminList,
                title: 'K3RNEL - Users',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'users/:id',
                component: UserDetail,
                title: 'K3RNEL - User Details',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'category',
                component: CategoryList,
                title: 'K3RNEL - Categories',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'category/:id',
                component: CategoryDetail,
                title: 'K3RNEL - Category Details',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'specialty',
                component: SpecialtyList,
                title: 'K3RNEL - Specialties',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'service',
                component: ServiceList,
                title: 'K3RNEL - Services',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'service/create',
                component: ServiceCreatePage,
                title: 'K3RNEL - Service Form',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'service/:id',
                component: ServiceDetail,
                title: 'K3RNEL - Service Details',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'service/:id/edit',
                component: ServiceUpdatePage,
                title: 'K3RNEL - Edit Service',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'professional',
                component: ProfessionalProfileList,
                title: 'K3RNEL - Professional Profiles',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'professional/agenda',
                component: AppointmentProfessionalAgenda,
                title: 'K3RNEL - Professional Agenda',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'PROFESSIONAL'] },
            },
            {
                path: 'professional/create',
                component: ProfessionalProfileCreatePage,
                title: 'K3RNEL - Professional Profile Form',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'professional/:id/edit',
                component: ProfessionalUpdatePage,
                title: 'K3RNEL - Edit Professional Profile',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'professional/:id',
                component: ProfessionalDetail,
                title: 'K3RNEL - Professional Profile Details',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'appointment',
                component: AppointmentListAdmin,
                title: 'K3RNEL - Appointments',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'appointment/create',
                component: AppointmentCreatePage,
                title: 'K3RNEL - Create Appointment',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN', 'USER'] },
            },
            {
                path: 'appointment/history',
                component: ClientHistoryComponent,
                title: 'K3RNEL - Mi Historial',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['USER', 'ADMIN'] },
            },
            {
                path: 'appointment/agenda',
                component: AppointmentAdminAgenda,
                title: 'K3RNEL - Admin Agenda',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'appointment/:id',
                component: AppointmentDetail,
                title: 'K3RNEL - Appointment Details',
                canActivate: [authGuard, roleGuard],
                data: { roles: ['ADMIN'] },
            },
            {
                path: 'login',
                component: Login,
                title: 'K3RNEL - Login'
            },
            {
                path: 'register',
                component: Register,
                title: 'K3RNEL - Register',
            },
            {
                path: 'perfil',
                component: Perfil,
                title: 'K3RNEL - Profile',
                canActivate: [authGuard],
            },
            {
                path: 'sin-autorizacion',
                component: SinAutorizacion,
                title: 'K3RNEL - No Authorization',
            },
            {
                path: 'reports',
                component: Reports,
                canActivate: [roleGuard],
                data: { roles: ['ADMIN'] },
                title: 'K3RNEL - Reports',
            },
        ]
    },
    {
        path: '**',
        redirectTo: ''
    }
];
