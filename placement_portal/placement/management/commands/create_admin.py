from django.core.management.base import BaseCommand
from django.contrib.auth.models import User

class Command(BaseCommand):
    help = 'Create admin user for placement portal'

    def handle(self, *args, **options):
        # Create superuser if it doesn't exist
        if not User.objects.filter(username='admin').exists():
            User.objects.create_superuser(
                username='admin',
                email='admin@placementportal.com',
                password='admin123',
                first_name='Admin',
                last_name='User'
            )
            self.stdout.write(
                self.style.SUCCESS('Successfully created admin user')
            )
        else:
            self.stdout.write(
                self.style.WARNING('Admin user already exists')
            )
        
        # Display login credentials
        self.stdout.write('\n' + '='*50)
        self.stdout.write('ADMIN LOGIN CREDENTIALS:')
        self.stdout.write('='*50)
        self.stdout.write('Username: admin')
        self.stdout.write('Password: admin123')
        self.stdout.write('='*50)
