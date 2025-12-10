from django.core.management.base import BaseCommand
from placement.models import Statistics, Mentor, Gallery, Job
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta

class Command(BaseCommand):
    help = 'Create sample data for placement portal'

    def handle(self, *args, **options):
        # Create sample statistics
        statistics_data = [
            {'label': 'Students Placed', 'value': '500+', 'icon': 'people', 'description': 'Students successfully placed in top companies'},
            {'label': 'Partner Companies', 'value': '100+', 'icon': 'business', 'description': 'Leading companies partnering with us'},
            {'label': 'Average Package', 'value': '₹8.5 LPA', 'icon': 'trending', 'description': 'Average salary package offered'},
            {'label': 'Success Rate', 'value': '95%', 'icon': 'school', 'description': 'Placement success rate'},
        ]
        
        for stat_data in statistics_data:
            stat, created = Statistics.objects.get_or_create(
                label=stat_data['label'],
                defaults=stat_data
            )
            if created:
                self.stdout.write(f'Created statistic: {stat.label}')

        # Create sample mentors
        mentors_data = [
            {
                'name': 'Dr. Sarah Johnson',
                'designation': 'Senior Software Engineer at Google',
                'bio': 'Experienced software engineer with 10+ years in tech industry. Specializes in machine learning and cloud computing.',
                'email': 'sarah.johnson@example.com',
                'linkedin': 'https://linkedin.com/in/sarahjohnson',
                'order': 1
            },
            {
                'name': 'Prof. Michael Chen',
                'designation': 'Data Science Lead at Microsoft',
                'bio': 'Data science expert with PhD in Computer Science. Passionate about mentoring students in AI and ML.',
                'email': 'michael.chen@example.com',
                'linkedin': 'https://linkedin.com/in/michaelchen',
                'order': 2
            },
            {
                'name': 'Ms. Priya Sharma',
                'designation': 'Product Manager at Amazon',
                'bio': 'Product management professional with expertise in e-commerce and user experience design.',
                'email': 'priya.sharma@example.com',
                'linkedin': 'https://linkedin.com/in/priyasharma',
                'order': 3
            }
        ]
        
        for mentor_data in mentors_data:
            mentor, created = Mentor.objects.get_or_create(
                name=mentor_data['name'],
                defaults=mentor_data
            )
            if created:
                self.stdout.write(f'Created mentor: {mentor.name}')

        # Create sample gallery items
        gallery_data = [
            {
                'title': 'Placement Drive 2024',
                'media_type': 'photo',
                'media_url': 'https://via.placeholder.com/400x300/1976d2/ffffff?text=Placement+Drive+2024',
                'program_name': 'Annual Placement Drive',
                'description': 'Annual placement drive conducted for final year students',
                'is_featured': True
            },
            {
                'title': 'Mock Interview Session',
                'media_type': 'photo',
                'media_url': 'https://via.placeholder.com/400x300/2e7d32/ffffff?text=Mock+Interview',
                'program_name': 'Interview Preparation',
                'description': 'Mock interview sessions to prepare students for real interviews',
                'is_featured': False
            },
            {
                'title': 'Career Guidance Workshop',
                'media_type': 'video',
                'media_url': 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                'program_name': 'Career Development',
                'description': 'Workshop on career guidance and professional development',
                'is_featured': True
            }
        ]
        
        for gallery_data_item in gallery_data:
            gallery, created = Gallery.objects.get_or_create(
                title=gallery_data_item['title'],
                defaults=gallery_data_item
            )
            if created:
                self.stdout.write(f'Created gallery item: {gallery.title}')

        # Create sample jobs
        admin_user = User.objects.filter(is_superuser=True).first()
        if admin_user:
            jobs_data = [
                {
                    'title': 'Software Engineer',
                    'company': 'TechCorp Solutions',
                    'description': 'We are looking for a talented software engineer to join our development team. You will work on cutting-edge projects and collaborate with experienced professionals.',
                    'requirements': 'Bachelor\'s degree in Computer Science, 2+ years experience, proficiency in Python/Java, knowledge of databases',
                    'location': 'Bangalore',
                    'salary_min': 600000,
                    'salary_max': 1200000,
                    'job_type': 'Full-time',
                    'deadline': timezone.now() + timedelta(days=30),
                    'posted_by': admin_user
                },
                {
                    'title': 'Data Analyst Intern',
                    'company': 'DataInsights Ltd',
                    'description': 'Join our data analytics team as an intern. Learn from industry experts and work on real-world data projects.',
                    'requirements': 'Currently pursuing Bachelor\'s/Master\'s in Data Science or related field, basic knowledge of SQL and Python',
                    'location': 'Mumbai',
                    'salary_min': 150000,
                    'salary_max': 300000,
                    'job_type': 'Internship',
                    'deadline': timezone.now() + timedelta(days=15),
                    'posted_by': admin_user
                },
                {
                    'title': 'Frontend Developer',
                    'company': 'WebCraft Studios',
                    'description': 'We need a creative frontend developer to build beautiful and responsive web applications.',
                    'requirements': 'Experience with React, HTML/CSS, JavaScript, responsive design, 1+ years experience',
                    'location': 'Delhi',
                    'salary_min': 500000,
                    'salary_max': 1000000,
                    'job_type': 'Full-time',
                    'deadline': timezone.now() + timedelta(days=45),
                    'posted_by': admin_user
                }
            ]
            
            for job_data in jobs_data:
                job, created = Job.objects.get_or_create(
                    title=job_data['title'],
                    company=job_data['company'],
                    defaults=job_data
                )
                if created:
                    self.stdout.write(f'Created job: {job.title} at {job.company}')

        self.stdout.write(
            self.style.SUCCESS('\nSuccessfully created sample data!')
        )
