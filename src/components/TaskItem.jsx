import React from 'react'

const TaskItem = React.memo(({ task, onToggle, onDelete }) => {
    return (
        <div className="task-item">
            <button
                className={`checkbox ${task.completed ? 'checked' : ''}`}
                onClick={() => onToggle(task.id)}
                role="checkbox"
                aria-checked={task.completed}
                aria-label={`Mark "${task.text}" as ${task.completed ? 'incomplete' : 'complete'}`}
            />
            <span
                className={`task-content ${task.completed ? 'done' : ''}`}
                onClick={() => onToggle(task.id)}
                style={{ cursor: 'pointer', userSelect: 'none' }}
            >
                <span className={`category-badge cat-${(task.category || 'personal').toLowerCase()}`}>
                    {task.category || 'Personal'}
                </span>
                {task.text}
            </span>
            <button
                className="delete-btn"
                onClick={(e) => {
                    e.stopPropagation();
                    onDelete(task.id);
                }}
                aria-label={`Delete task: ${task.text}`}
            >
                ×
            </button>
        </div>
    )
})

TaskItem.displayName = 'TaskItem'

export default TaskItem
