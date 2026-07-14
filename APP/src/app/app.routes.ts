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
import { AppointmentList } from './pages/appointment/appointment-list/appointment-list';
import { AppointmentDetail } from './pages/appointment/appointment-detail/appointment-detail';
import { AppointmentCreatePage } from './pages/appointment/appointment-create/appointment-create';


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
                title: 'K3RNEL - Users'
            },
            {
                path: 'users/:id',
                component: UserDetail,
                title: 'K3RNEL - User Details'
            },
            {
                path: 'category',
                component: CategoryList,
                title: 'K3RNEL - Categories'
            },
            {
                path: 'category/:id',
                component: CategoryDetail,
                title: 'K3RNEL - Category Details'
            },
            {
                path: 'specialty',
                component: SpecialtyList,
                title: 'K3RNEL - Specialties'
            },
            {
                path: 'service',
                component: ServiceList,
                title: 'K3RNEL - Services'
            },
            {
                path: 'service/create',
                component: ServiceCreatePage,
                title: 'K3RNEL - Service Form'
            },
            {
                path: 'service/:id',
                component: ServiceDetail,
                title: 'K3RNEL - Service Details'
            },
            {
                path: 'service/:id/edit',
                component: ServiceUpdatePage,
                title: 'K3RNEL - Edit Service'
            },
            {
                path: 'professional',
                component: ProfessionalProfileList,
                title: 'K3RNEL - Professional Profiles'
            },
            {
                path: 'professional/create',
                component: ProfessionalProfileCreatePage,
                title: 'K3RNEL - Professional Profile Form'
            },
            {
                path: 'professional/:id/edit',
                component: ProfessionalUpdatePage,
                title: 'K3RNEL - Edit Professional Profile'
            },
            {
                path: 'professional/:id',
                component: ProfessionalDetail,
                title: 'K3RNEL - Professional Profile Details'
            },
            {
                path: 'appointment',
                component: AppointmentList,
                title: 'K3RNEL - Appointments'
            },
            {
                path: 'appointment/create',
                component: AppointmentCreatePage,
                title: 'K3RNEL - Create Appointment'
            },
            {
                path: 'appointment/:id',
                component: AppointmentDetail,
                title: 'K3RNEL - Appointment Details'
            }
        ]
    },
    {
        path: '**',
        redirectTo: ''
    }
];
