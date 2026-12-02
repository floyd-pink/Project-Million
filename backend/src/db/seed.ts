import 'dotenv/config';
import { AppDataSource } from './data-source.js';
import { UserEntity } from '../modules/users/entities/user.entity.js';
import { Project } from '../modules/projects/entities/project.entity.js';
import { TaskEntity } from '../modules/tasks/entities/tasks.entity.js';
import { TaskStatus } from '../modules/tasks/enum/task-status.enum.js';
import { TaskPriority } from '../modules/tasks/enum/task-priority.enum.js';
import * as bcrypt from 'bcrypt';

function getSeedPassword(): string {
  const value = process.env.SEED_PASSWORD;
  if (!value) throw new Error('Set SEED_PASSWORD before running the seed');
  return value;
}

const password = getSeedPassword();

const db = await AppDataSource.initialize();

try {
  const users = db.getRepository(UserEntity);
  const projects = db.getRepository(Project);
  const tasks = db.getRepository(TaskEntity);

  async function getUser(name: string, email: string) {
    const existing = await users.findOneBy({ email });
    if (existing) {
      if (!(await bcrypt.compare(password, existing.passwordHash))) {
        existing.passwordHash = await bcrypt.hash(password, 10);
        await users.save(existing);
      }
      return existing;
    }

    const user = users.create({ name, email, role: 'USER' });
    user.password = password;
    return users.save(user);
  }

  async function getProject(name: string, owner: UserEntity) {
    const existing = await projects.findOne({
      where: { projectName: name, owner: { id: owner.id } },
    });
    if (existing) return existing;

    return projects.save(
      projects.create({
        projectName: name,
        description: 'Local demo project',
        owner,
      }),
    );
  }

  async function addTask(
    project: Project,
    title: string,
    assignee: UserEntity,
    status: TaskStatus,
    priority: TaskPriority,
  ) {
    const existing = await tasks.findOne({
      where: { project: { projectId: project.projectId }, title },
    });
    if (existing) return;

    await tasks.save(
      tasks.create({
        project,
        title,
        assignee,
        status,
        priority,
        description: null,
        dueDate: null,
      }),
    );
  }
  const ram = await getUser('Ram Sherpa', 'ram.demo@example.com');
  const sita = await getUser('Sita Tharu', 'sita.demo@example.com');
  const gita = await getUser('Gita Rai', 'gita.demo@example.com');
  const bibek = await getUser('Bibek Nepal', 'bibek.demo@example.com');

  const websiteProject = await getProject('Company Website Redesign', ram);
  const apiProject = await getProject('Task Tracker API', sita);

  await addTask(
    websiteProject,
    'Design homepage hero section',
    gita,
    TaskStatus.IN_PROGRESS,
    TaskPriority.HIGH,
  );
  await addTask(
    websiteProject,
    'Design mobile navigation menu',
    gita,
    TaskStatus.TODO,
    TaskPriority.MEDIUM,
  );
  await addTask(
    websiteProject,
    'Build contact form with validation',
    bibek,
    TaskStatus.TODO,
    TaskPriority.HIGH,
  );
  await addTask(
    websiteProject,
    'Fix footer layout on mobile screens',
    bibek,
    TaskStatus.DONE,
    TaskPriority.LOW,
  );
  await addTask(
    websiteProject,
    'Optimize images for faster page load',
    ram,
    TaskStatus.IN_PROGRESS,
    TaskPriority.MEDIUM,
  );
  await addTask(
    websiteProject,
    'Write content for About Us page',
    sita,
    TaskStatus.TODO,
    TaskPriority.LOW,
  );
  await addTask(
    websiteProject,
    'Set up Google Analytics tracking',
    ram,
    TaskStatus.TODO,
    TaskPriority.MEDIUM,
  );
  await addTask(
    websiteProject,
    'Test website on Chrome and Firefox',
    gita,
    TaskStatus.TODO,
    TaskPriority.MEDIUM,
  );
  await addTask(
    websiteProject,
    'Fix broken links on services page',
    bibek,
    TaskStatus.DONE,
    TaskPriority.MEDIUM,
  );
  await addTask(
    websiteProject,
    'Add dark mode toggle',
    ram,
    TaskStatus.TODO,
    TaskPriority.LOW,
  );
  await addTask(
    websiteProject,
    'Prepare website launch checklist',
    sita,
    TaskStatus.IN_PROGRESS,
    TaskPriority.HIGH,
  );
  await addTask(
    websiteProject,
    'Take backup before deployment',
    ram,
    TaskStatus.TODO,
    TaskPriority.HIGH,
  );

  await addTask(
    apiProject,
    'Design API rate limit strategy',
    sita,
    TaskStatus.IN_PROGRESS,
    TaskPriority.HIGH,
  );
  await addTask(
    apiProject,
    'Write API documentation',
    bibek,
    TaskStatus.TODO,
    TaskPriority.MEDIUM,
  );
  await addTask(
    apiProject,
    'Fix API timeout on task list endpoint',
    ram,
    TaskStatus.TODO,
    TaskPriority.HIGH,
  );
  await addTask(
    apiProject,
    'Add Redis caching to project API',
    sita,
    TaskStatus.TODO,
    TaskPriority.MEDIUM,
  );
  await addTask(
    apiProject,
    'Write unit tests for auth service',
    gita,
    TaskStatus.IN_PROGRESS,
    TaskPriority.MEDIUM,
  );
  await addTask(
    apiProject,
    'Review pull requests',
    ram,
    TaskStatus.DONE,
    TaskPriority.LOW,
  );

  console.log('Demo data seeded successfully');
} finally {
  await db.destroy();
}
