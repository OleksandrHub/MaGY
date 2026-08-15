import React from 'react';
import type { Task } from '../types';
import { useTaskStore } from '../../../store/useTaskStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface TaskCardProps {
  task: Task;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task }) => {
  const { toggleTask, toggleSubtask, postponeTask } = useTaskStore();

  return (
    <Card className="bg-[#1E1E1E] border border-[#333] text-magy-light-text mb-4 shadow-md">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="flex items-center gap-3">
          <Checkbox
            checked={task.isCompleted}
            onCheckedChange={() => toggleTask(task.id)}
            className="border-magy-violet-primary data-[state=checked]:bg-magy-lime-primary data-[state=checked]:text-magy-dark-bg"
          />
          <CardTitle
            className={`text-lg font-body ${task.isCompleted ? 'line-through text-gray-500' : 'text-magy-light-text'
              }`}
          >
            {task.title}
          </CardTitle>
        </div>

        <div className="flex gap-2">
          <Badge className="bg-magy-violet-primary text-magy-dark-bg font-bold">
            {task.type}
          </Badge>
          {task.priority === 'HIGH' && (
            <Badge className="bg-magy-error text-magy-dark-bg">HIGH</Badge>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {/* Послідовні підзадачі */}
        {task.subtasks.length > 0 && (
          <div className="mt-3 pl-6 flex flex-col gap-2 border-l-2 border-magy-violet-primary/30">
            {task.subtasks.map((st, index) => {
              const isLocked =
                index > 0 && !task.subtasks[index - 1].isCompleted && !st.isCompleted;

              return (
                <div key={st.id} className="flex items-center gap-2">
                  <Checkbox
                    checked={st.isCompleted}
                    disabled={isLocked}
                    onCheckedChange={() => toggleSubtask(task.id, st.id)}
                    className="border-magy-teal-primary data-[state=checked]:bg-magy-teal-primary"
                  />
                  <span
                    className={`text-sm font-body ${st.isCompleted
                        ? 'line-through text-gray-500'
                        : isLocked
                          ? 'text-gray-600 cursor-not-allowed'
                          : 'text-magy-light-text'
                      }`}
                  >
                    Крок {st.order}: {st.title} {isLocked && '🔒 (Заблоковано)'}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {task.postponeCount >= 2 && !task.isCompleted && (
          <div className="mt-4 p-3 bg-magy-warning/10 border border-magy-warning rounded-lg text-xs text-magy-warning flex items-center justify-between">
            <span>💡 Цю задачу відкладено {task.postponeCount} рази. Розбити її на дрібніші кроки?</span>
            <Button size="sm" className="bg-magy-warning text-magy-dark-bg font-bold hover:bg-yellow-400">
              Декомпозувати
            </Button>
          </div>
        )}

        <div className="mt-3 flex justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => postponeTask(task.id)}
            className="text-gray-400 hover:text-magy-lime-primary"
          >
            Відкласти (+1)
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};