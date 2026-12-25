import com.sun.jdi.*;
import com.sun.jdi.event.BreakpointEvent;
import com.sun.jdi.request.EventRequest;
import java.io.*;

class Pause {
    public static void main(String[] args) throws Exception {
        var connector = Bootstrap.virtualMachineManager().attachingConnectors().stream()
            .filter(c -> c.name().equals("com.sun.jdi.SocketAttach")).findFirst().orElseThrow();
        var options = connector.defaultArguments();
        options.get("hostname").setValue("127.0.0.1");
        options.get("port").setValue(args[0]);
        var vm = connector.attach(options);
        var input = new BufferedReader(new InputStreamReader(System.in));
        try {
            for (int i = 1; i < args.length; i++) {
                if (!"arm".equals(input.readLine())) return;
                boolean store = i == 2;
                String type = store ? "store.util.NitriteVersionDocumentStore" : "services.MappingControllerService";
                var cls = vm.classesByName("org.finos.calm." + type).getFirst();
                var methods = cls.methodsByName(args[i]).stream().filter(m -> switch (m.name()) {
                    case "createVersion" -> m.argumentTypeNames().get(3).equals("java.lang.String");
                    case "addArchitectureVersion" -> m.argumentTypeNames().size() == 6;
                    default -> true;
                }).toList();
                if (methods.size() != 1) throw new IllegalStateException(methods.toString());
                var bp = vm.eventRequestManager().createBreakpointRequest(methods.getFirst().location());
                bp.setSuspendPolicy(EventRequest.SUSPEND_EVENT_THREAD);
                bp.enable();
                System.out.println("armed");
                boolean hit = false;
                while (!hit) {
                    var events = vm.eventQueue().remove(20000);
                    if (events == null) throw new IllegalStateException("missed breakpoint");
                    for (var event : events) {
                        if (!(event instanceof BreakpointEvent stop) || stop.request() != bp) continue;
                        bp.disable(); // Let the publisher use the same method.
                        var thread = stop.thread();
                        var params = thread.frame(0).getArgumentValues();
                        var key = (ObjectReference) params.get(store ? 2 : args[i].equals("addArchitectureVersion") ? 3 : 0);
                        var version = store ? (StringReference) key : (StringReference) key.getValue(key.referenceType().fieldByName("version"));
                        System.out.println("paused " + version.value() + " " + type + "." + args[i] + ":" + stop.location().lineNumber());
                        if (!"resume".equals(input.readLine()) || !thread.isSuspended()) throw new IllegalStateException("lost hold");
                        hit = true;
                    }
                    events.resume();
                }
                System.out.println("resumed");
            }
        } finally {
            vm.dispose();
        }
    }
}
