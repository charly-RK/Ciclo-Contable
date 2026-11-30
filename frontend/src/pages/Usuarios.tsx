import { useState, useEffect } from "react";
import {
  Users as UsersIcon,
  Plus,
  Search,
  MoreHorizontal,
  Mail,
  Shield,
  Edit,
  Trash2,
  Key,
  UserCheck,
  UserX,
  Copy,
  RefreshCw,
  Save,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import api from "@/services/api";
import { ROLES, ROLE_DISPLAY } from "@/config/roles";

const timeAgo = (dateString?: string) => {
  if (!dateString) return "Nunca";
  
  // Tratar UTC e intentar extraerlo directamente de modo seguro
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return "Hace un momento";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `Hace ${diffInMinutes} min`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `Hace ${diffInHours} h`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `Hace ${diffInDays} días`;
};

const getActivityStatus = (dateString?: string) => {
  if (!dateString) return "bg-red-500"; // Inactivo si nunca entró
  
  const date = new Date(dateString);
  const now = new Date();
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  
  if (diffInMinutes < 30) return "bg-green-500"; // < 30 min (Activo)
  if (diffInMinutes < 1440) return "bg-orange-500"; // < 1 día (Ausente)
  return "bg-red-500"; // > 1 día (Inactivo)
};

export default function Users() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterState, setFilterState] = useState<"todos" | "activos" | "inactivos" | "roles">("todos");
  const [isNewUserOpen, setIsNewUserOpen] = useState(false);
  const [isEditUserOpen, setIsEditUserOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    action: () => void;
  }>({
    isOpen: false,
    title: "",
    description: "",
    action: () => {}
  });

  const { toast } = useToast();

  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  
  const [formData, setFormData] = useState({
    nombre: "",
    apellido: "",
    email: "",
    rol_id: ""
  });

  const [formErrors, setFormErrors] = useState({
    nombre: "",
    apellido: "",
    email: "",
    rol_id: ""
  });

  const [editData, setEditData] = useState({
    usuario_id: 0,
    nombre: "",
    apellido: "",
    email: "",
    rol_id: "",
    original_rol_id: ""
  });

  const fetchRoles = async () => {
    try {
      const res = await api.get('/usuario/roles');
      setRoles(res.data.roles || []);
    } catch (error) {
      console.error("Error al cargar roles:", error);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/usuario/usuarios');
      setUsers(res.data.usuarios || []);
    } catch (error) {
      console.error("Error al cargar usuarios:", error);
    }
  };

  useEffect(() => {
    fetchRoles();
    fetchUsers();
  }, []);

  const soloLetras = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    let error = "";
    if (field === "nombre" || field === "apellido") {
      if (value && !soloLetras.test(value)) error = "Solo se permiten letras";
    }
    if (field === "email") {
      if (value && !emailValido.test(value)) error = "Formato de correo inválido";
    }
    setFormErrors((prev) => ({ ...prev, [field]: error }));
  };

  const handleEditChange = (field: string, value: string) => {
    setEditData((prev) => ({ ...prev, [field]: value }));
  };

  const handleCrearUsuario = async () => {
    // Validaciones antes de enviar
    const errors = {
      nombre: !formData.nombre ? "El nombre es obligatorio" : !soloLetras.test(formData.nombre) ? "Solo se permiten letras" : "",
      apellido: !formData.apellido ? "El apellido es obligatorio" : !soloLetras.test(formData.apellido) ? "Solo se permiten letras" : "",
      email: !formData.email ? "El correo es obligatorio" : !emailValido.test(formData.email) ? "Formato de correo inválido" : "",
      rol_id: !formData.rol_id ? "Debe seleccionar un rol" : "",
    };
    setFormErrors(errors);
    if (Object.values(errors).some(e => e)) return;

    try {
      await api.post('/usuario/usuarios', formData);
      toast({ title: "Éxito", description: "Usuario creado y enlace de activación enviado al correo." });
      setIsNewUserOpen(false);
      setFormData({ nombre: "", apellido: "", email: "", rol_id: "" });
      setFormErrors({ nombre: "", apellido: "", email: "", rol_id: "" });
      fetchUsers();
    } catch (error: any) {
      toast({ 
        variant: "destructive", 
        title: "Error al crear", 
        description: error.response?.data?.msg || "Ocurrió un error inesperado." 
      });
    }
  };

  const openEditModal = (user: any) => {
    setEditData({
      usuario_id: user.usuario_id,
      nombre: user.nombre || "",
      apellido: user.apellido || "",
      email: user.email || "",
      rol_id: String(user.rol_id) || "",
      original_rol_id: String(user.rol_id) || ""
    });
    setIsEditUserOpen(true);
  };

  const handleGuardarEdicion = async () => {
    if (!editData.nombre || !editData.apellido || !editData.email || !editData.rol_id) {
      toast({ variant: "destructive", title: "Datos incompletos", description: "Por favor, complete el nombre, apellido, correo y rol." });
      return;
    }
    try {
      await api.put(`/usuario/usuarios/${editData.usuario_id}`, {
        nombre: editData.nombre,
        apellido: editData.apellido,
        email: editData.email
      });

      if (editData.rol_id !== editData.original_rol_id) {
        await api.patch(`/usuario/usuarios/${editData.usuario_id}/rol`, {
          rol_id: parseInt(editData.rol_id)
        });
      }

      toast({ title: "Éxito", description: "Información del usuario actualizada correctamente." });
      setIsEditUserOpen(false);
      fetchUsers();
    } catch (error: any) {
      toast({ 
        variant: "destructive", 
        title: "Error al actualizar", 
        description: error.response?.data?.msg || "Ocurrió un error inesperado al editar." 
      });
    }
  };

  const confirmEliminarUsuario = (id: number) => {
    setConfirmDialog({
      isOpen: true,
      title: "¿Eliminar Usuario?",
      description: "Esta acción dará de baja al usuario en el sistema. ¿Deseas continuar?",
      action: async () => {
        try {
          await api.delete(`/usuario/usuarios/${id}`);
          toast({ title: "Eliminado", description: "El usuario ha sido dado de baja." });
          fetchUsers();
        } catch (error: any) {
          toast({ 
            variant: "destructive", 
            title: "Error", 
            description: error.response?.data?.msg || "Ocurrió un error al eliminar." 
          });
        }
      }
    });
  };

  const confirmCambiarEstado = (id: number, estado_actual: boolean) => {
    const accion = estado_actual ? "desactivar" : "activar";
    setConfirmDialog({
      isOpen: true,
      title: `¿${estado_actual ? 'Desactivar' : 'Activar'} Usuario?`,
      description: `¿Estás seguro de que deseas ${accion} este usuario?`,
      action: async () => {
        try {
          await api.patch(`/usuario/usuarios/${id}/estado`, { activo: !estado_actual });
          toast({ title: "Éxito", description: `Usuario ${estado_actual ? 'desactivado' : 'activado'} correctamente.` });
          fetchUsers();
        } catch (error: any) {
          toast({ 
            variant: "destructive", 
            title: "Error", 
            description: error.response?.data?.msg || `Ocurrió un error al ${accion}.` 
          });
        }
      }
    });
  };

  const confirmReenviarActivacion = (id: number) => {
    setConfirmDialog({
      isOpen: true,
      title: "¿Reenviar Enlace de Activación?",
      description: "Se enviará un nuevo correo electrónico al usuario con un enlace para que defina su contraseña. El enlace anterior dejará de ser válido. ¿Deseas continuar?",
      action: async () => {
        try {
          await api.post(`/usuario/usuarios/${id}/reenviar-activacion`);
          toast({ title: "Enviado", description: "Se ha reenviado el enlace de activación exitosamente." });
        } catch (error: any) {
          toast({ 
            variant: "destructive", 
            title: "Error al reenviar", 
            description: error.response?.data?.msg || "Ocurrió un error al intentar reenviar el enlace." 
          });
        }
      }
    });
  };



  const filteredUsers = users.filter((user) => {
    const matchesSearch = user.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          user.apellido?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          user.email?.toLowerCase().includes(searchTerm.toLowerCase());
                          
    if (!matchesSearch) return false;

    if (filterState === "activos") return user.activo === true;
    if (filterState === "inactivos") return user.activo === false;
    
    return true;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterState]);

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginadas = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const activeUsers = users.filter((u) => u.activo === true).length;
  const pendingOrInactiveUsers = users.length - activeUsers;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">Usuarios y Roles</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Gestiona los usuarios y permisos del sistema
          </p>
        </div>
        <Dialog open={isNewUserOpen} onOpenChange={setIsNewUserOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-primary text-white">
              <Plus className="w-4 h-4 mr-2" />
              Nuevo Usuario
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Agregar nuevo usuario</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nombre</Label>
                  <Input 
                    placeholder="Nombres" 
                    value={formData.nombre}
                    onChange={(e) => handleInputChange("nombre", e.target.value)}
                    className={formErrors.nombre ? "border-destructive" : ""}
                  />
                  {formErrors.nombre && (
                    <p className="text-xs text-destructive">{formErrors.nombre}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Apellido</Label>
                  <Input 
                    placeholder="Apellidos" 
                    value={formData.apellido}
                    onChange={(e) => handleInputChange("apellido", e.target.value)}
                    className={formErrors.apellido ? "border-destructive" : ""}
                  />
                  {formErrors.apellido && (
                    <p className="text-xs text-destructive">{formErrors.apellido}</p>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input 
                  type="email" 
                  placeholder="correo@empresa.com" 
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  className={formErrors.email ? "border-destructive" : ""}
                />
                {formErrors.email && (
                  <p className="text-xs text-destructive">{formErrors.email}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label>Rol <span className="text-destructive">*</span></Label>
                <Select value={formData.rol_id} onValueChange={(val) => handleInputChange("rol_id", val)}>
                  <SelectTrigger className={formErrors.rol_id ? "border-destructive" : ""}>
                    <SelectValue placeholder="Seleccionar rol" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles
                      .filter((role) => Object.values(ROLES).includes(role.nombre))
                      .map((role) => (
                        <SelectItem key={role.rol_id} value={String(role.rol_id)}>
                          {role.nombre}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {formErrors.rol_id && (
                  <p className="text-xs text-destructive">{formErrors.rol_id}</p>
                )}
              </div>

              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={() => setIsNewUserOpen(false)}>
                  Cancelar
                </Button>
                <Button className="gradient-primary text-white" onClick={handleCrearUsuario}>
                  Crear Usuario
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Modal de Edición */}
      <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Editar Información de Usuario</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nombre</Label>
                <Input 
                  placeholder="Nombres" 
                  value={editData.nombre}
                  onChange={(e) => handleEditChange("nombre", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Apellido</Label>
                <Input 
                  placeholder="Apellidos" 
                  value={editData.apellido}
                  onChange={(e) => handleEditChange("apellido", e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input 
                type="email" 
                placeholder="correo@empresa.com" 
                value={editData.email}
                onChange={(e) => handleEditChange("email", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Rol</Label>
              <Select value={editData.rol_id} onValueChange={(val) => handleEditChange("rol_id", val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar rol" />
                </SelectTrigger>
                <SelectContent>
                  {roles
                    .filter((role) => Object.values(ROLES).includes(role.nombre))
                    .map((role) => (
                      <SelectItem key={role.rol_id} value={String(role.rol_id)}>
                        {role.nombre}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setIsEditUserOpen(false)}>
                Cancelar
              </Button>
              <Button className="gradient-primary text-white" onClick={handleGuardarEdicion}>
                <Save className="w-4 h-4 mr-2" />
                Guardar Cambios
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Estadísticas — siempre 4 columnas, compactas en mobile */}
      <div className="grid grid-cols-4 gap-2 md:gap-4">
        <Card
          className={`cursor-pointer transition-all hover:border-primary/50 ${filterState === 'todos' ? 'border-primary ring-1 ring-primary shadow-sm' : ''}`}
          onClick={() => setFilterState('todos')}
        >
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-primary/10">
              <UsersIcon className="w-4 h-4 md:w-5 md:h-5 text-primary" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{users.length}</p>
            <p className="text-xs text-muted-foreground leading-tight">Total</p>
          </CardContent>
        </Card>
        <Card
          className={`cursor-pointer transition-all hover:border-success/50 ${filterState === 'activos' ? 'border-success ring-1 ring-success shadow-sm' : ''}`}
          onClick={() => setFilterState('activos')}
        >
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-success/10">
              <UserCheck className="w-4 h-4 md:w-5 md:h-5 text-success" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{activeUsers}</p>
            <p className="text-xs text-muted-foreground leading-tight">Activos</p>
          </CardContent>
        </Card>
        <Card
          className={`cursor-pointer transition-all hover:border-warning/50 ${filterState === 'inactivos' ? 'border-warning ring-1 ring-warning shadow-sm' : ''}`}
          onClick={() => setFilterState('inactivos')}
        >
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-warning/10">
              <UserX className="w-4 h-4 md:w-5 md:h-5 text-warning" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{pendingOrInactiveUsers}</p>
            <p className="text-xs text-muted-foreground leading-tight">Inactivos</p>
          </CardContent>
        </Card>
        <Card
          className={`cursor-pointer transition-all hover:border-primary/50 ${filterState === 'roles' ? 'border-primary ring-1 ring-primary shadow-sm' : ''}`}
          onClick={() => setFilterState('roles')}
        >
          <CardContent className="flex flex-col items-center justify-center gap-1 p-2 md:p-4 text-center">
            <div className="p-1.5 md:p-2 rounded-lg bg-primary/10">
              <Shield className="w-4 h-4 md:w-5 md:h-5 text-primary" />
            </div>
            <p className="text-lg md:text-2xl font-bold leading-tight">{roles.length}</p>
            <p className="text-xs text-muted-foreground leading-tight">Roles</p>
          </CardContent>
        </Card>
      </div>

      {filterState !== "roles" && (
        <>
          {/* Busqueda */}
          <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar usuarios..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Tabla de Usuarios */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead className="hidden sm:table-cell">Rol</TableHead>
              <TableHead className="hidden sm:table-cell">Estado</TableHead>
              <TableHead className="hidden md:table-cell">Último Acceso</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
            </TableHeader>
            <TableBody>
              {paginadas.map((user) => (
                <TableRow key={user.usuario_id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-shrink-0">
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {user.nombre?.charAt(0)}{user.apellido?.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <span
                          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-background ${getActivityStatus(user.ultimo_acceso)}`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{user.nombre} {user.apellido}</p>
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        {/* Rol + estado visibles en mobile debajo del nombre */}
                        <div className="flex gap-1 mt-0.5 sm:hidden">
                          <Badge variant="outline" className="text-xs py-0 h-4">{ROLE_DISPLAY[user.rol] || user.rol}</Badge>
                          <Badge variant={user.activo ? "default" : "secondary"} className="text-xs py-0 h-4">
                            {user.activo ? "Activo" : "Inactivo"}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant="outline">{ROLE_DISPLAY[user.rol] || user.rol}</Badge>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant={user.activo ? "default" : "secondary"}>
                      {user.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground text-xs">
                    {timeAgo(user.ultimo_acceso)}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditModal(user)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Editar Datos Básicos
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => confirmReenviarActivacion(user.usuario_id)}>
                          <Mail className="w-4 h-4 mr-2" />
                          Reenviar Activación
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => confirmCambiarEstado(user.usuario_id, user.activo)}>
                          {user.activo ? <UserX className="w-4 h-4 mr-2" /> : <UserCheck className="w-4 h-4 mr-2" />}
                          {user.activo ? "Desactivar" : "Activar"} Usuario
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" onClick={() => confirmEliminarUsuario(user.usuario_id)}>
                          <Trash2 className="w-4 h-4 mr-2" />
                          Eliminar Cuenta
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {paginadas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">
                    No se encontraron usuarios.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="p-4 border-t flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
            <p className="text-sm text-muted-foreground">
              Mostrando {(currentPage - 1) * itemsPerPage + 1} a {Math.min(currentPage * itemsPerPage, filteredUsers.length)} de {filteredUsers.length} usuarios
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Siguiente
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </Card>
      </>
      )}

      {/* Roles del Sistema */}
      {filterState === "roles" && (
      <Card id="roles-section" className="animate-in fade-in slide-in-from-bottom-4 duration-500">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Roles del Sistema
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {roles.map((role) => (
              <div
                key={role.rol_id}
                className="p-4 rounded-lg border border-border hover:border-primary/50 transition-colors"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-4 h-4 text-primary" />
                  <h4 className="font-medium text-foreground">{role.nombre}</h4>
                </div>
                <p className="text-sm text-muted-foreground">{role.descripcion}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      )}

      {/* AlertDialog Modal Compartido */}
      <AlertDialog open={confirmDialog.isOpen} onOpenChange={(open) => setConfirmDialog(prev => ({ ...prev, isOpen: open }))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmDialog.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDialog.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              confirmDialog.action();
              setConfirmDialog(prev => ({ ...prev, isOpen: false }));
            }} className="gradient-primary text-white">
              Continuar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
