import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { DepartmentId, ViewMode, DrapeType, type Surgery, type OperatingRoom, type Department } from './types';
import { DEPARTMENTS, OPERATING_ROOMS, INITIAL_SURGERIES, DRAPE_TYPES, GANTT_START_HOUR, GANTT_END_HOUR, GANTT_TOTAL_HOURS, PIXELS_PER_MINUTE, GANTT_ROW_HEIGHT } from './constants';

// --- UTILITY FUNCTIONS ---
const timeToMinutes = (time: string): number => {
  if (!time || !time.includes(':')) return 0;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const minutesToTime = (minutes: number): string => {
  const totalMinutes = Math.round(minutes);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const getDepartmentInfo = (deptId: DepartmentId): Department => {
  return DEPARTMENTS.find(d => d.id === deptId) || { id: deptId, name: deptId, color: 'bg-gray-400', textColor: 'text-black'};
};

const getOperatingRoomInfo = (roomId: number): OperatingRoom | undefined => {
  return OPERATING_ROOMS.find(r => r.id === roomId);
};


const changeDate = (dateStr: string, days: number): string => {
    const date = new Date(dateStr);
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
}

// --- ICON COMPONENTS ---
const CalendarIcon: React.FC<{ className?: string }> = ({ className }) => (<svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>);
const PlusIcon: React.FC<{ className?: string }> = ({ className }) => (<svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>);
const ConflictIcon: React.FC<{ className?: string }> = ({ className }) => (<svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor"><path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.74a3 3 0 01-2.598 4.502H4.644a3 3 0 01-2.598-4.502L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" /></svg>);
const ChevronLeftIcon: React.FC<{ className?: string }> = ({ className }) => (<svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>);
const ChevronRightIcon: React.FC<{ className?: string }> = ({ className }) => (<svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>);


// --- UI COMPONENTS ---

interface HeaderProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onAddSurgery: () => void;
  currentDate: string;
  onDateChange: (date: string) => void;
  onPrevDay: () => void;
  onNextDay: () => void;
}
const Header: React.FC<HeaderProps> = ({ viewMode, onViewModeChange, onAddSurgery, currentDate, onDateChange, onPrevDay, onNextDay }) => (
    <header className="bg-white shadow-md p-4 flex justify-between items-center sticky top-0 z-30">
      <div className="flex items-center space-x-4">
        <h1 className="text-2xl font-bold text-gray-800">Synch-Op</h1>
        <div className="flex items-center bg-gray-100 rounded-lg p-1">
          {(Object.values(ViewMode) as ViewMode[]).map(mode => (
            <button key={mode} onClick={() => onViewModeChange(mode)} className={`px-4 py-1 rounded-md text-sm font-semibold transition-colors duration-200 ${viewMode === mode ? 'bg-blue-600 text-white shadow' : 'text-gray-600 hover:bg-gray-200'}`}>{mode}</button>
          ))}
        </div>
      </div>
      <div className="flex items-center space-x-4">
        <div className="flex items-center">
            <button onClick={onPrevDay} className="p-2 rounded-md hover:bg-gray-200"><ChevronLeftIcon className="w-5 h-5 text-gray-600" /></button>
            <div className="relative">
                <input type="date" value={currentDate} onChange={(e) => onDateChange(e.target.value)} className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 p-2.5" />
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none"><CalendarIcon className="w-5 h-5 text-gray-500" /></div>
            </div>
            <button onClick={onNextDay} className="p-2 rounded-md hover:bg-gray-200"><ChevronRightIcon className="w-5 h-5 text-gray-600" /></button>
        </div>
        <button onClick={onAddSurgery} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg flex items-center transition-transform duration-150 ease-in-out hover:scale-105"><PlusIcon className="w-5 h-5 mr-2" /> Thêm ca mổ</button>
      </div>
    </header>
);

interface SurgeryBlockProps {
  surgery: Surgery;
  onDragStart: (e: React.MouseEvent<HTMLDivElement>, surgery: Surgery) => void;
  onResizeStart: (e: React.MouseEvent<HTMLDivElement>, surgery: Surgery, direction: 'left' | 'right') => void;
  onDoubleClick: (surgery: Surgery) => void;
}
const SurgeryBlock: React.FC<SurgeryBlockProps> = ({ surgery, onDragStart, onResizeStart, onDoubleClick }) => {
    const startMinutes = timeToMinutes(surgery.startTime);
    const endMinutes = timeToMinutes(surgery.endTime);
    const duration = endMinutes - startMinutes;
    const ganttOffsetMinutes = GANTT_START_HOUR * 60;
    const { color, textColor } = getDepartmentInfo(surgery.department);
    const deptColor = surgery.isConflicting ? 'bg-red-600' : color;
    const effectiveTextColor = surgery.isConflicting ? 'text-white' : textColor;

    return (
      <div
        style={{ left: `${(startMinutes - ganttOffsetMinutes) * PIXELS_PER_MINUTE}px`, width: `${duration * PIXELS_PER_MINUTE}px` }}
        onMouseDown={(e) => onDragStart(e, surgery)}
        onDoubleClick={() => onDoubleClick(surgery)}
        className={`absolute h-full p-2 rounded-lg shadow-md flex flex-col justify-center text-xs transition-all duration-200 group ${deptColor} ${effectiveTextColor}`}
        title={`${surgery.procedure} - ${surgery.patientName} (${surgery.startTime} - ${surgery.endTime})`}
      >
        <div 
            className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize"
            onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, surgery, 'left'); }}
        ></div>
        <div>
            <div className="font-bold truncate">{surgery.isConflicting && <ConflictIcon className="w-4 h-4 inline mr-1 animate-pulse" />}{surgery.procedure}</div>
            <div className="truncate">{surgery.patientName}, {surgery.patientAge}t - {surgery.diagnosis}</div>
        </div>
         <div 
            className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize"
            onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, surgery, 'right'); }}
        ></div>
      </div>
    );
};

interface GanttChartProps {
    surgeries: Surgery[];
    onSurgeryUpdate: (surgery: Surgery) => void;
    onEditSurgery: (surgery: Surgery) => void;
}
const GanttChart: React.FC<GanttChartProps> = ({ surgeries, onSurgeryUpdate, onEditSurgery }) => {
    const ganttRef = useRef<HTMLDivElement>(null);
    const [interaction, setInteraction] = useState<{ type: 'drag' | 'resize', surgery: Surgery, initialMouseX: number, direction?: 'left' | 'right' } | null>(null);
    const ghostRef = useRef<HTMLDivElement>(null);
    const timeIndicatorRef = useRef<HTMLDivElement>(null);

    const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>, surgery: Surgery, type: 'drag' | 'resize', direction?: 'left'|'right') => {
        if (e.button !== 0) return;
        e.stopPropagation();
        setInteraction({ type, surgery, initialMouseX: e.clientX, direction });
        if (ghostRef.current) {
            const rect = (e.currentTarget.closest('.absolute') as HTMLElement).getBoundingClientRect();
             ghostRef.current.style.width = `${rect.width}px`;
             ghostRef.current.innerHTML = `<div class="font-bold truncate">${surgery.procedure}</div>`;
        }
    }, []);

    const handleMouseMove = useCallback((e: MouseEvent) => {
        if (!interaction || !ganttRef.current || !ghostRef.current || !timeIndicatorRef.current) return;
        
        const ganttRect = ganttRef.current.getBoundingClientRect();
        const { surgery, type, initialMouseX, direction } = interaction;
        
        let newStartTimeStr = surgery.startTime;
        let newEndTimeStr = surgery.endTime;
        
        const deltaX = e.clientX - initialMouseX;
        const deltaMinutes = Math.round(deltaX / PIXELS_PER_MINUTE);

        if (type === 'drag') {
            const initialLeft = (timeToMinutes(surgery.startTime) - GANTT_START_HOUR * 60) * PIXELS_PER_MINUTE;
            const x = initialLeft + deltaX;
            const y = e.clientY - ganttRect.top - (GANTT_ROW_HEIGHT / 2);
            
            ghostRef.current.style.transform = `translate(${x}px, ${y}px)`;
            ghostRef.current.style.display = 'block';

            timeIndicatorRef.current.style.transform = `translate(${e.clientX - ganttRect.left + 15}px, ${e.clientY - ganttRect.top + 15}px)`;
            timeIndicatorRef.current.style.display = 'block';

            const minutesFromStart = Math.round(x / PIXELS_PER_MINUTE);
            const totalMinutes = GANTT_START_HOUR * 60 + minutesFromStart;
            const newStartTime = minutesToTime(Math.max(GANTT_START_HOUR * 60, totalMinutes));
            const duration = timeToMinutes(surgery.endTime) - timeToMinutes(surgery.startTime);
            const newEndTime = minutesToTime(timeToMinutes(newStartTime) + duration);
            newStartTimeStr = newStartTime;
            newEndTimeStr = newEndTime;

        } else { // Resizing
            const startMinutes = timeToMinutes(surgery.startTime);
            const endMinutes = timeToMinutes(surgery.endTime);
            if (direction === 'left') {
                const newStartMinutes = Math.min(startMinutes + deltaMinutes, endMinutes - 15);
                newStartTimeStr = minutesToTime(newStartMinutes);
            } else {
                const newEndMinutes = Math.max(endMinutes + deltaMinutes, startMinutes + 15);
                newEndTimeStr = minutesToTime(newEndMinutes);
            }
             timeIndicatorRef.current.style.transform = `translate(${e.clientX - ganttRect.left + 15}px, ${e.clientY - ganttRect.top + 15}px)`;
             timeIndicatorRef.current.style.display = 'block';
        }
        
        timeIndicatorRef.current.textContent = `${newStartTimeStr} - ${newEndTimeStr}`;
    }, [interaction]);

    const handleMouseUp = useCallback((e: MouseEvent) => {
        if (!interaction || !ganttRef.current) return;
        
        const { surgery, type, initialMouseX, direction } = interaction;
        const ganttRect = ganttRef.current.getBoundingClientRect();
        let updatedSurgery = { ...surgery };

        if (type === 'drag') {
            const yPos = e.clientY - ganttRect.top;
            const roomIndex = Math.floor(yPos / GANTT_ROW_HEIGHT);
            const newRoomId = OPERATING_ROOMS[roomIndex]?.id;

            if (newRoomId !== undefined) {
                 const initialLeft = (timeToMinutes(surgery.startTime) - GANTT_START_HOUR * 60) * PIXELS_PER_MINUTE;
                const deltaX = e.clientX - initialMouseX;
                const xPos = initialLeft + deltaX;
                const minutesFromStart = Math.round(xPos / PIXELS_PER_MINUTE);
                const totalMinutes = GANTT_START_HOUR * 60 + minutesFromStart;
                const newStartTime = minutesToTime(Math.max(GANTT_START_HOUR * 60, totalMinutes));
                
                const duration = timeToMinutes(surgery.endTime) - timeToMinutes(surgery.startTime);
                const newEndTime = minutesToTime(timeToMinutes(newStartTime) + duration);

                updatedSurgery = {...updatedSurgery, roomId: newRoomId, startTime: newStartTime, endTime: newEndTime};
            }
        } else { // Resize
            const deltaX = e.clientX - initialMouseX;
            const deltaMinutes = Math.round(deltaX / PIXELS_PER_MINUTE);
            const startMinutes = timeToMinutes(surgery.startTime);
            const endMinutes = timeToMinutes(surgery.endTime);

            if (direction === 'left') {
                const newStartMinutes = Math.min(startMinutes + deltaMinutes, endMinutes - 15); // Ensure min duration
                updatedSurgery.startTime = minutesToTime(newStartMinutes);
            } else {
                const newEndMinutes = Math.max(endMinutes + deltaMinutes, startMinutes + 15); // Ensure min duration
                updatedSurgery.endTime = minutesToTime(newEndMinutes);
            }
        }

        onSurgeryUpdate(updatedSurgery);
        setInteraction(null);
    }, [interaction, onSurgeryUpdate]);
    
     useEffect(() => {
        const upHandler = (e: MouseEvent) => handleMouseUp(e);
        const moveHandler = (e: MouseEvent) => handleMouseMove(e);
        
        if (interaction) {
            document.addEventListener('mousemove', moveHandler);
            document.addEventListener('mouseup', upHandler);
        } else {
            if (ghostRef.current) ghostRef.current.style.display = 'none';
            if (timeIndicatorRef.current) timeIndicatorRef.current.style.display = 'none';
        }
        
        return () => {
            document.removeEventListener('mousemove', moveHandler);
            document.removeEventListener('mouseup', upHandler);
        }
    }, [interaction, handleMouseUp, handleMouseMove]);

    const timeHeaders = Array.from({ length: GANTT_TOTAL_HOURS + 1 }, (_, i) => GANTT_START_HOUR + i);
    const totalWidth = GANTT_TOTAL_HOURS * 60 * PIXELS_PER_MINUTE;
    
    return (
        <div className="flex flex-col flex-grow p-4 bg-gray-50 overflow-hidden">
            <div className="flex-shrink-0 flex items-stretch">
                <div className="w-40 bg-gray-100 p-2 border-r border-b border-gray-300 flex items-center justify-center font-semibold text-gray-700">Phòng</div>
                <div className="flex-grow relative h-10 border-b border-gray-300">
                    {timeHeaders.map(hour => (<div key={hour} className="absolute top-0 h-full flex flex-col items-center justify-end text-xs text-gray-500" style={{ left: `${(hour - GANTT_START_HOUR) * 60 * PIXELS_PER_MINUTE}px` }}><span className="font-semibold">{`${String(hour).padStart(2, '0')}:00`}</span><div className="w-px h-2 bg-gray-400 mt-1"></div></div>))}
                </div>
            </div>
            <div ref={ganttRef} className="flex-grow overflow-auto">
                <div className="relative" style={{ width: `${totalWidth}px`, height: `${OPERATING_ROOMS.length * GANTT_ROW_HEIGHT}px` }}>
                    {OPERATING_ROOMS.map((room, index) => (
                        <div key={room.id} className="absolute flex items-stretch border-b border-gray-200" style={{ top: `${index * GANTT_ROW_HEIGHT}px`, height: `${GANTT_ROW_HEIGHT}px`, width: '100%' }}>
                            <div className="w-40 flex-shrink-0 bg-white p-2 border-r border-gray-200 flex items-center justify-center font-bold text-gray-600 sticky left-0 z-10">{room.name}</div>
                            <div className="absolute left-40 top-0 bottom-0 right-0">
                                {Array.from({ length: GANTT_TOTAL_HOURS }, (_, i) => (<div key={i} className="absolute top-0 h-full w-px bg-gray-200" style={{ left: `${i * 60 * PIXELS_PER_MINUTE}px` }}></div>))}
                                {surgeries.filter(s => s.roomId === room.id).map(s => <SurgeryBlock key={s.id} surgery={s} onDragStart={(e, surg) => handleMouseDown(e, surg, 'drag')} onResizeStart={(e, surg, dir) => handleMouseDown(e, surg, 'resize', dir)} onDoubleClick={onEditSurgery} />)}
                            </div>
                        </div>
                    ))}
                    <div ref={ghostRef} className="absolute top-0 h-20 p-2 rounded-lg shadow-lg bg-blue-300 bg-opacity-70 backdrop-blur-sm border-2 border-blue-500 pointer-events-none hidden text-white"></div>
                    <div ref={timeIndicatorRef} className="absolute top-0 rounded-md bg-black bg-opacity-70 text-white text-sm font-mono p-2 pointer-events-none hidden z-50"></div>
                </div>
            </div>
        </div>
    );
};

interface ListViewProps {
    surgeries: Surgery[];
    groupBy: 'department' | 'room';
    onEditSurgery: (surgery: Surgery) => void;
}
const ListView: React.FC<ListViewProps> = ({ surgeries, groupBy, onEditSurgery }) => {
    const [filter, setFilter] = useState<string>('all');
    
    const items = useMemo(() => (groupBy === 'department' ? DEPARTMENTS : OPERATING_ROOMS), [groupBy]);
    
    const filteredSurgeries = useMemo(() => {
        if (filter === 'all') return surgeries;
        if (groupBy === 'department') return surgeries.filter(s => s.department === filter);
        return surgeries.filter(s => s.roomId === Number(filter));
    }, [surgeries, filter, groupBy]);

    const groupedSurgeries = useMemo(() => {
        return items
            .filter(item => filter === 'all' || (groupBy === 'department' ? item.id === filter : item.id === Number(filter)))
            .map(item => ({
                ...item,
                surgeries: filteredSurgeries
                    .filter(s => (groupBy === 'department' ? s.department === item.id : s.roomId === item.id))
                    .sort((a,b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
            }));
    }, [filteredSurgeries, items, filter, groupBy]);

    const getGroupHeaderStyle = (group: any) => {
        if (groupBy === 'department') {
            const { color, textColor } = getDepartmentInfo(group.id as DepartmentId);
            return { colorClass: color, textColorClass: textColor };
        }
        const roomInfo = getOperatingRoomInfo(group.id as number);
        return { colorClass: roomInfo?.color || 'bg-gray-600', textColorClass: roomInfo?.textColor || 'text-white' };
    };


    return (
        <div className="p-6 bg-gray-100 flex-grow overflow-y-auto">
            <div className="mb-4 bg-white p-3 rounded-lg shadow-sm sticky top-0 z-10">
                <label htmlFor="filter" className="block text-sm font-medium text-gray-700">Lọc theo {groupBy === 'department' ? 'Khoa' : 'Phòng Mổ'}</label>
                <select id="filter" value={filter} onChange={e => setFilter(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md">
                    <option value="all">Tất cả</option>
                    {items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
            </div>
            <div className="space-y-6">
                 {groupedSurgeries.map(group => {
                     const { colorClass, textColorClass } = getGroupHeaderStyle(group);
                     return (
                    <div key={group.id} className="bg-white rounded-xl shadow-md overflow-hidden">
                        <div className={`p-4 ${colorClass}`}>
                            <h2 className={`text-xl font-bold ${textColorClass}`}>{group.name} ({group.surgeries.length} ca)</h2>
                        </div>
                        <ul className="divide-y divide-gray-200">
                            {group.surgeries.length > 0 ? group.surgeries.map(s => {
                                const room = s.roomId ? OPERATING_ROOMS.find(r => r.id === s.roomId) : null;
                                return (
                                <li key={s.id} className="p-4 hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => onEditSurgery(s)}>
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-semibold text-lg text-gray-800">{s.procedure}</p>
                                            <p className="text-sm text-gray-600">{s.patientName}, {s.patientAge} tuổi - {s.diagnosis}</p>
                                            <p className="text-sm text-gray-500 mt-1">Phòng: <span className="font-semibold">{room ? room.name : 'Chưa xếp'}</span></p>
                                        </div>
                                        <div className="text-right flex-shrink-0 ml-4">
                                            <p className="font-mono text-base text-blue-600">{s.startTime} - {s.endTime}</p>
                                            { groupBy !== 'department' && (
                                                <p className={`text-xs font-bold px-2 py-0.5 rounded-full mt-1 inline-block ${getDepartmentInfo(s.department).color} ${getDepartmentInfo(s.department).textColor}`}>
                                                    {s.department}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </li>
                                )}) : <li className="p-4 text-gray-500 italic">Không có ca mổ nào được lên lịch.</li>}
                        </ul>
                    </div>
                 )})}
            </div>
        </div>
    );
};

const UnassignedSidebar: React.FC<{ surgeries: Surgery[], onEditSurgery: (surgery: Surgery) => void }> = ({ surgeries, onEditSurgery }) => (
    <aside className="w-64 bg-gray-100 border-l border-gray-300 p-4 flex flex-col">
      <h2 className="text-lg font-bold text-gray-800 mb-4">Ca chờ xếp lịch ({surgeries.length})</h2>
      <div className="flex-grow overflow-y-auto space-y-3">
        {surgeries.length > 0 ? surgeries.map(s => (
          <div key={s.id} onClick={() => onEditSurgery(s)} className="bg-white p-3 rounded-lg shadow-sm cursor-pointer hover:shadow-md hover:border-blue-500 border border-transparent transition-all">
            <p className="font-semibold text-gray-900">{s.procedure}</p>
            <p className="text-sm text-gray-600">{s.patientName}</p>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${getDepartmentInfo(s.department).color} ${getDepartmentInfo(s.department).textColor}`}>{s.department}</span>
          </div>
        )) : <p className="text-sm text-gray-500 italic mt-4">Không có ca mổ nào đang chờ.</p>}
      </div>
    </aside>
);

const DrapeCountView: React.FC<{ surgeries: Surgery[] }> = ({ surgeries }) => {
    const { countsByRoom, totalCounts } = useMemo(() => {
        const result: { [key: number]: { name: string, counts: { [key: string]: number }, others: string[] } } = {};
        const totals: { counts: { [key: string]: number }, others: number } = { counts: {}, others: 0 };

        OPERATING_ROOMS.forEach(room => {
            result[room.id] = { name: room.name, counts: {}, others: [] };
        });

        surgeries.forEach(surgery => {
            if (surgery.roomId) {
                const roomData = result[surgery.roomId];
                if (surgery.drapeType === 'Khác') {
                    if(surgery.drapeOther) {
                        roomData.others.push(surgery.drapeOther);
                        totals.others++;
                    }
                } else if (surgery.drapeType) {
                    roomData.counts[surgery.drapeType] = (roomData.counts[surgery.drapeType] || 0) + 1;
                    totals.counts[surgery.drapeType] = (totals.counts[surgery.drapeType] || 0) + 1;
                }
            }
        });

        return { countsByRoom: Object.values(result), totalCounts: totals };
    }, [surgeries]);

    return (
        <div className="p-6 bg-gray-100 flex-grow overflow-y-auto">
            <h1 className="text-2xl font-bold text-gray-800 mb-6">Tổng kết số lượng săng theo phòng mổ</h1>
            
            <div className="bg-white rounded-xl shadow-lg p-6 mb-8 border-t-4 border-blue-600">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Tổng cộng toàn bệnh viện</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {DRAPE_TYPES.map(type => (
                        <div key={type} className="bg-gray-50 p-3 rounded-lg text-center">
                            <p className="text-sm text-gray-600">{type}</p>
                            <p className="text-2xl font-bold text-blue-600">{totalCounts.counts[type] || 0}</p>
                        </div>
                    ))}
                     <div className="bg-gray-50 p-3 rounded-lg text-center">
                        <p className="text-sm text-gray-600">Khác</p>
                        <p className="text-2xl font-bold text-blue-600">{totalCounts.others || 0}</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {countsByRoom.map(roomData => (
                    <div key={roomData.name} className="bg-white rounded-xl shadow-md overflow-hidden">
                        <div className={`p-4 ${getOperatingRoomInfo(OPERATING_ROOMS.find(r=>r.name === roomData.name)!.id)?.color}`}>
                            <h2 className={`text-xl font-bold ${getOperatingRoomInfo(OPERATING_ROOMS.find(r=>r.name === roomData.name)!.id)?.textColor}`}>{roomData.name}</h2>
                        </div>
                        <div className="p-4">
                            <h3 className="font-semibold text-gray-700 mb-2">Loại săng tiêu chuẩn:</h3>
                            <ul className="space-y-1">
                                {DRAPE_TYPES.map(type => (
                                    <li key={type} className="flex justify-between items-center text-sm">
                                        <span className="text-gray-600">{type}:</span>
                                        <span className="font-bold text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">{roomData.counts[type] || 0}</span>
                                    </li>
                                ))}
                            </ul>
                             {roomData.others.length > 0 && (
                                <>
                                    <h3 className="font-semibold text-gray-700 mt-4 mb-2">Loại khác:</h3>
                                    <ul className="space-y-1 list-disc list-inside">
                                        {roomData.others.map((other, index) => (
                                            <li key={index} className="text-sm text-gray-600">{other}</li>
                                        ))}
                                    </ul>
                                </>
                             )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};


interface SurgeryModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (surgery: Surgery) => void;
    surgery: Surgery | null;
    currentDate: string;
}
const SurgeryModal: React.FC<SurgeryModalProps> = ({ isOpen, onClose, onSave, surgery, currentDate }) => {
    const [formData, setFormData] = useState<Omit<Surgery, 'id' | 'isConflicting'>>(getInitialFormData());

    useEffect(() => {
        if (surgery) {
            setFormData({ ...surgery });
        } else {
            setFormData(getInitialFormData());
        }
    }, [surgery, isOpen, currentDate]);

    function getInitialFormData(): Omit<Surgery, 'id' | 'isConflicting'> {
        return { patientName: '', patientAge: 0, diagnosis: '', procedure: '', department: DepartmentId.GENERAL, date: currentDate, startTime: '08:00', endTime: '09:00', roomId: null, specialRequirements: [], drapeType: null, drapeOther: '' };
    }

    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSave({ ...formData, id: surgery?.id || Date.now() }); };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-start md:items-center p-4 pt-8 md:pt-4 overflow-y-auto">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md md:max-w-2xl max-h-[90vh] flex flex-col">
                <div className="p-4 border-b"><h2 className="text-xl font-bold text-gray-800">{surgery ? 'Chỉnh sửa ca mổ' : 'Thêm ca mổ mới'}</h2></div>
                <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div><label className="block text-sm font-medium text-gray-700">Ngày mổ</label><input type="date" name="date" value={formData.date} onChange={e => setFormData(p => ({...p, date: e.target.value}))} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required /></div>
                         <div><label className="block text-sm font-medium text-gray-700">Khoa</label><select name="department" value={formData.department} onChange={e => setFormData(p => ({...p, department: e.target.value as DepartmentId}))} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm">{DEPARTMENTS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div><label className="block text-sm font-medium text-gray-700">Tên BN</label><input type="text" name="patientName" value={formData.patientName} onChange={e => setFormData(p => ({...p, patientName: e.target.value}))} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required /></div>
                        <div><label className="block text-sm font-medium text-gray-700">Tuổi</label><input type="number" name="patientAge" value={formData.patientAge} onChange={e => setFormData(p => ({...p, patientAge: parseInt(e.target.value, 10) || 0}))} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required /></div>
                    </div>
                    <div><label className="block text-sm font-medium text-gray-700">Chẩn đoán</label><input type="text" name="diagnosis" value={formData.diagnosis} onChange={e => setFormData(p => ({...p, diagnosis: e.target.value}))} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required/></div>
                    <div><label className="block text-sm font-medium text-gray-700">Phẫu thuật</label><input type="text" name="procedure" value={formData.procedure} onChange={e => setFormData(p => ({...p, procedure: e.target.value}))} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required/></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div><label className="block text-sm font-medium text-gray-700">Giờ bắt đầu</label><input type="time" name="startTime" value={formData.startTime} onChange={e => setFormData(p => ({...p, startTime: e.target.value}))} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" /></div>
                        <div><label className="block text-sm font-medium text-gray-700">Giờ kết thúc</label><input type="time" name="endTime" value={formData.endTime} onChange={e => setFormData(p => ({...p, endTime: e.target.value}))} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" /></div>
                    </div>
                    <div><label className="block text-sm font-medium text-gray-700">Phòng Mổ (Để trống nếu chưa xếp)</label><select name="roomId" value={formData.roomId ?? ''} onChange={e => setFormData(p => ({...p, roomId: e.target.value ? Number(e.target.value) : null}))} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"><option value="">-- Chưa xếp phòng --</option>{OPERATING_ROOMS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
                    
                    <div className="pt-2">
                        <label className="block text-sm font-medium text-gray-700">Yêu cầu săng</label>
                        <div className="mt-2 space-y-2">
                            {DRAPE_TYPES.map(type => (
                                <div key={type} className="flex items-center">
                                    <input id={`drape-${type}`} name="drapeType" type="radio" value={type} checked={formData.drapeType === type} onChange={() => setFormData(p => ({...p, drapeType: type}))} className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300" />
                                    <label htmlFor={`drape-${type}`} className="ml-3 block text-sm font-medium text-gray-700">{type}</label>
                                </div>
                            ))}
                            <div className="flex items-center">
                                <input id="drape-other" name="drapeType" type="radio" value="Khác" checked={formData.drapeType === 'Khác'} onChange={() => setFormData(p => ({...p, drapeType: 'Khác'}))} className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300" />
                                <label htmlFor="drape-other" className="ml-3 block text-sm font-medium text-gray-700">Khác</label>
                            </div>
                            {formData.drapeType === 'Khác' && (
                                <input type="text" placeholder="Ghi rõ loại săng" value={formData.drapeOther} onChange={e => setFormData(p => ({...p, drapeOther: e.target.value}))} className="mt-1 ml-7 block w-full max-w-xs rounded-md border-gray-300 shadow-sm" />
                            )}
                        </div>
                    </div>

                </form>
                <div className="p-4 bg-gray-50 border-t flex justify-end space-x-2"><button type="button" onClick={onClose} className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded">Hủy</button><button type="submit" onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">Lưu</button></div>
            </div>
        </div>
    );
};


// --- MAIN APP COMPONENT ---
export default function App() {
  const [surgeries, setSurgeries] = useState<Surgery[]>(INITIAL_SURGERIES);
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.ROOM);
  const [currentDate, setCurrentDate] = useState(new Date().toISOString().split('T')[0]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSurgery, setEditingSurgery] = useState<Surgery | null>(null);

  const surgeriesForCurrentDate = useMemo(() => {
    const todaysSurgeries = surgeries.filter(s => s.date === currentDate);
    const assigned = todaysSurgeries.filter(s => s.roomId !== null);
    const conflicts = new Set<number>();
    
    for (let i = 0; i < assigned.length; i++) {
        for (let j = i + 1; j < assigned.length; j++) {
            const s1 = assigned[i], s2 = assigned[j];
            if (s1.roomId === s2.roomId && (timeToMinutes(s1.startTime) < timeToMinutes(s2.endTime) && timeToMinutes(s2.startTime) < timeToMinutes(s1.endTime))) {
                conflicts.add(s1.id);
                conflicts.add(s2.id);
            }
        }
    }
    
    return todaysSurgeries.map(s => ({...s, isConflicting: conflicts.has(s.id) }));
  }, [surgeries, currentDate]);
  
  const unassignedSurgeries = useMemo(() => surgeriesForCurrentDate.filter(s => s.roomId === null), [surgeriesForCurrentDate]);
  const assignedSurgeries = useMemo(() => surgeriesForCurrentDate.filter(s => s.roomId !== null), [surgeriesForCurrentDate]);

  const handleAddSurgeryClick = () => { setEditingSurgery(null); setIsModalOpen(true); };
  const handleEditSurgery = (surgery: Surgery) => { setEditingSurgery(surgery); setIsModalOpen(true); };
  
  const handleSaveSurgery = (surgeryToSave: Surgery) => {
    setSurgeries(prev => {
        const index = prev.findIndex(s => s.id === surgeryToSave.id);
        if (index > -1) return prev.map(s => s.id === surgeryToSave.id ? surgeryToSave : s);
        return [...prev, surgeryToSave];
    });
    setIsModalOpen(false);
  };
  
  const handleSurgeryUpdate = useCallback((updatedSurgery: Surgery) => {
    setSurgeries(prev => prev.map(s => s.id === updatedSurgery.id ? updatedSurgery : s));
  }, []);

  const renderContent = () => {
    switch (viewMode) {
        case ViewMode.ROOM:
            return <GanttChart surgeries={assignedSurgeries} onSurgeryUpdate={handleSurgeryUpdate} onEditSurgery={handleEditSurgery} />;
        case ViewMode.DEPARTMENT:
            return <ListView surgeries={surgeriesForCurrentDate} groupBy="department" onEditSurgery={handleEditSurgery} />;
        case ViewMode.ROOM_LIST:
             return <ListView surgeries={assignedSurgeries} groupBy="room" onEditSurgery={handleEditSurgery} />;
        case ViewMode.DRAPE_COUNT:
            return <DrapeCountView surgeries={assignedSurgeries} />;
        default:
            return null;
    }
  }

  return (
    <div className="h-screen w-screen bg-gray-100 flex flex-col font-sans">
      <Header
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onAddSurgery={handleAddSurgeryClick}
        currentDate={currentDate}
        onDateChange={setCurrentDate}
        onPrevDay={() => setCurrentDate(d => changeDate(d, -1))}
        onNextDay={() => setCurrentDate(d => changeDate(d, 1))}
      />
      <main className="flex-grow flex overflow-hidden">
        <div className="flex-grow flex flex-col">{renderContent()}</div>
        {viewMode === ViewMode.ROOM && <UnassignedSidebar surgeries={unassignedSurgeries} onEditSurgery={handleEditSurgery} />}
      </main>
      <SurgeryModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveSurgery}
        surgery={editingSurgery}
        currentDate={currentDate}
      />
    </div>
  );
}