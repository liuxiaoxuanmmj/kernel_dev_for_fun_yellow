import { Injectable } from '@nestjs/common'

export interface AnalysisTask {
  taskId: string
  type: 'database' | 'keywords' | 'file-content'
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress: number
  result?: any
  error?: string
  createdAt: Date
  updatedAt: Date
}

@Injectable()
export class AnalysisTaskService {
  private tasks: Map<string, AnalysisTask> = new Map()

  createTask(type: AnalysisTask['type']): string {
    const taskId = `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const task: AnalysisTask = {
      taskId,
      type,
      status: 'pending',
      progress: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    this.tasks.set(taskId, task)
    return taskId
  }

  updateTask(taskId: string, updates: Partial<AnalysisTask>): void {
    const task = this.tasks.get(taskId)
    if (task) {
      Object.assign(task, updates, { updatedAt: new Date() })
      this.tasks.set(taskId, task)
    }
  }

  getTask(taskId: string): AnalysisTask | undefined {
    return this.tasks.get(taskId)
  }

  deleteTask(taskId: string): void {
    this.tasks.delete(taskId)
  }

  cleanOldTasks(): void {
    const now = Date.now()
    const maxAge = 24 * 60 * 60 * 1000
    for (const [taskId, task] of this.tasks.entries()) {
      if (now - task.createdAt.getTime() > maxAge) {
        this.tasks.delete(taskId)
      }
    }
  }
}
